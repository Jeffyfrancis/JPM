const API_BASE = "/api/db";

export async function loadCollection<T>(name: string): Promise<T> {
  try {
    const res = await fetch(`${API_BASE}/${name}`);
    if (!res.ok) throw new Error("Failed");
    return await res.json();
  } catch {
    return (["integrations", "counters"].includes(name) ? {} : []) as T;
  }
}

export async function saveCollection<T>(name: string, data: T): Promise<void> {
  try {
    await fetch(`${API_BASE}/${name}`, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(data),
    });
  } catch {
    console.error(`Failed to save: ${name}`);
  }
}
