import { createClient } from "@supabase/supabase-js";

const url = import.meta.env.VITE_SUPABASE_URL as string;
const key = import.meta.env.VITE_SUPABASE_ANON_KEY as string;

if (!url || !key) {
  console.warn("Supabase env vars missing. Data will not persist.");
}

const supabase = createClient(url, key);

const emptyFor = (name: string) =>
  (["integrations", "counters"].includes(name) ? {} : []) as unknown;

export async function loadCollection<T>(name: string): Promise<T> {
  try {
    const { data, error } = await supabase
      .from("collections")
      .select("data")
      .eq("name", name)
      .maybeSingle();
    if (error || !data) return emptyFor(name) as T;
    return (data.data ?? emptyFor(name)) as T;
  } catch {
    return emptyFor(name) as T;
  }
}

export async function saveCollection<T>(name: string, data: T): Promise<void> {
  try {
    const { error } = await supabase
      .from("collections")
      .upsert({ name, data, updated_at: new Date().toISOString() });
    if (error) console.error(`Failed to save ${name}:`, error);
  } catch (e) {
    console.error(`Failed to save ${name}:`, e);
  }
}
