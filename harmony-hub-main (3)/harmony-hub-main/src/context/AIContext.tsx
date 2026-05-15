import { createContext, useContext, useState, useEffect, ReactNode, useCallback } from "react";

export type AIProvider = "openrouter" | "openai" | "gemini";

export interface AIConfig {
  provider: AIProvider;
  apiKey: string;
  model: string;
}

interface AIContextType {
  config: AIConfig;
  updateConfig: (c: Partial<AIConfig>) => void;
  isConfigured: boolean;
}

const AI_STORAGE_KEY = "epoms_ai_config";

const defaultConfig: AIConfig = {
  provider: "openrouter",
  apiKey: "",
  model: "openrouter/free",
};

const models: Record<AIProvider, string[]> = {
  openrouter: ["openrouter/free"],
  openai: ["gpt-4o-mini", "gpt-4o", "gpt-4-turbo", "gpt-3.5-turbo"],
  gemini: ["gemini-1.5-flash", "gemini-1.5-pro", "gemini-pro"],
};

export const getModelsForProvider = (p: AIProvider) => models[p];

const AIContext = createContext<AIContextType | null>(null);

function loadAIConfig(): AIConfig {
  try {
    const raw = localStorage.getItem(AI_STORAGE_KEY);
    if (raw) return { ...defaultConfig, ...JSON.parse(raw) };
  } catch {}
  return defaultConfig;
}

export const AIProvider_ = ({ children }: { children: ReactNode }) => {
  const [config, setConfig] = useState<AIConfig>(loadAIConfig);

  useEffect(() => {
    localStorage.setItem(AI_STORAGE_KEY, JSON.stringify(config));
  }, [config]);

  const updateConfig = useCallback((c: Partial<AIConfig>) => {
    setConfig((prev) => ({ ...prev, ...c }));
  }, []);

  const isConfigured = !!config.apiKey;

  return (
    <AIContext.Provider value={{ config, updateConfig, isConfigured }}>
      {children}
    </AIContext.Provider>
  );
};

export const useAI = () => {
  const ctx = useContext(AIContext);
  if (!ctx) throw new Error("useAI must be used within AIProvider");
  return ctx;
};

function getEndpointAndHeaders(config: AIConfig) {
  if (config.provider === "openrouter") {
    return {
      url: "https://openrouter.ai/api/v1/chat/completions",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${config.apiKey}`,
        "HTTP-Referer": window.location.origin,
        "X-Title": "EPOMS",
      },
    };
  }
  if (config.provider === "openai") {
    return {
      url: "https://api.openai.com/v1/chat/completions",
      headers: {
        "Content-Type": "application/json",
        "Authorization": `Bearer ${config.apiKey}`,
      },
    };
  }
  // gemini handled separately
  return { url: "", headers: {} };
}

export async function callAI(
  config: AIConfig,
  systemPrompt: string,
  userMessage: string,
  tools?: any[],
  toolChoice?: any
): Promise<any> {
  if (!config.apiKey) throw new Error("API key not configured");

  if (config.provider === "gemini") {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${config.model}:generateContent?key=${config.apiKey}`;
    const body: any = {
      contents: [{ parts: [{ text: `${systemPrompt}\n\nUser: ${userMessage}` }] }],
    };
    if (tools) {
      body.tools = [{ function_declarations: tools.map((t: any) => t.function) }];
    }
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (!res.ok) {
      const err = await res.text();
      throw new Error(`Gemini error ${res.status}: ${err}`);
    }
    const data = await res.json();
    const candidate = data.candidates?.[0];
    const part = candidate?.content?.parts?.[0];
    if (part?.functionCall) {
      return {
        choices: [{
          message: {
            tool_calls: [{
              function: { name: part.functionCall.name, arguments: JSON.stringify(part.functionCall.args) },
            }],
          },
        }],
      };
    }
    return {
      choices: [{ message: { content: part?.text || "" } }],
    };
  }

  // OpenRouter and OpenAI use the same OpenAI-compatible format
  const { url, headers } = getEndpointAndHeaders(config);
  const body: any = {
    model: config.model,
    messages: [
      { role: "system", content: systemPrompt },
      { role: "user", content: userMessage },
    ],
  };
  if (tools) { body.tools = tools; body.tool_choice = toolChoice || "auto"; }

  const res = await fetch(url, {
    method: "POST",
    headers,
    body: JSON.stringify(body),
  });
  if (!res.ok) {
    const err = await res.text();
    throw new Error(`${config.provider} error ${res.status}: ${err}`);
  }
  return res.json();
}

export async function streamAIChat(
  config: AIConfig,
  messages: { role: string; content: string }[],
  onDelta: (text: string) => void,
  onDone: () => void,
  tools?: any[]
) {
  if (!config.apiKey) throw new Error("API key not configured");

  if (config.provider === "gemini") {
    const url = `https://generativelanguage.googleapis.com/v1beta/models/${config.model}:generateContent?key=${config.apiKey}`;
    const lastUser = messages.filter(m => m.role === "user").pop();
    const system = messages.find(m => m.role === "system");
    const body: any = {
      contents: [{ parts: [{ text: `${system?.content || ""}\n\n${lastUser?.content || ""}` }] }],
    };
    if (tools) {
      body.tools = [{ function_declarations: tools.map((t: any) => t.function) }];
    }
    const res = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(body),
    });
    if (!res.ok) throw new Error(`Gemini error ${res.status}`);
    const data = await res.json();
    const part = data.candidates?.[0]?.content?.parts?.[0];
    if (part?.functionCall) {
      onDone();
      return { name: part.functionCall.name, arguments: JSON.stringify(part.functionCall.args) };
    }
    if (part?.text) onDelta(part.text);
    onDone();
    return null;
  }

  // OpenRouter and OpenAI - both support streaming with same format
  const { url, headers } = getEndpointAndHeaders(config);
  const body: any = {
    model: config.model,
    messages,
    stream: true,
  };
  if (tools) { body.tools = tools; body.tool_choice = "auto"; }

  const res = await fetch(url, {
    method: "POST",
    headers,
    body: JSON.stringify(body),
  });
  if (!res.ok) throw new Error(`${config.provider} error ${res.status}`);
  if (!res.body) throw new Error("No response body");

  const reader = res.body.getReader();
  const decoder = new TextDecoder();
  let buffer = "";
  let toolCallAccumulator: any = null;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    buffer += decoder.decode(value, { stream: true });

    let idx: number;
    while ((idx = buffer.indexOf("\n")) !== -1) {
      let line = buffer.slice(0, idx);
      buffer = buffer.slice(idx + 1);
      if (line.endsWith("\r")) line = line.slice(0, -1);
      if (!line.startsWith("data: ")) continue;
      const jsonStr = line.slice(6).trim();
      if (jsonStr === "[DONE]") { onDone(); return toolCallAccumulator; }
      try {
        const parsed = JSON.parse(jsonStr);
        const delta = parsed.choices?.[0]?.delta;
        if (delta?.content) onDelta(delta.content);
        if (delta?.tool_calls) {
          for (const tc of delta.tool_calls) {
            if (tc.function?.name) {
              toolCallAccumulator = { name: tc.function.name, arguments: tc.function.arguments || "" };
            } else if (tc.function?.arguments && toolCallAccumulator) {
              toolCallAccumulator.arguments += tc.function.arguments;
            }
          }
        }
      } catch {}
    }
  }
  onDone();
  return toolCallAccumulator;
}
