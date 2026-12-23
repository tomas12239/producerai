export type VocalRemoverMode = "separate_vocal" | "split_stem";

export type VocalRemoverTrack = {
  id: string;
  title: string;
  url: string;
};

const KIE_STEM_KEY_MAP: ReadonlyArray<readonly [string, string]> = [
  ["vocalUrl", "vocals"],
  ["vocal_url", "vocals"],
  ["instrumentalUrl", "other"],
  ["instrumental_url", "other"],
  ["backingVocalsUrl", "backing_vocals"],
  ["drumsUrl", "drums"],
  ["bassUrl", "bass"],
  ["guitarUrl", "guitar"],
  ["pianoUrl", "piano"],
  ["keyboardUrl", "keyboard"],
  ["percussionUrl", "percussion"],
  ["stringsUrl", "strings"],
  ["synthUrl", "synth"],
  ["fxUrl", "fx"],
  ["brassUrl", "brass"],
  ["woodwindsUrl", "woodwinds"],
];

const TRACK_TITLES: Record<string, string> = {
  vocals: "Vocals",
  other: "Instrumental",
  backing_vocals: "Backing Vocals",
  drums: "Drums",
  bass: "Bass",
  guitar: "Guitar",
  piano: "Piano",
  keyboard: "Keyboard",
  percussion: "Percussion",
  strings: "Strings",
  synth: "Synth",
  fx: "FX",
  brass: "Brass",
  woodwinds: "Woodwinds",
};

export function extractKieVocalOutputMap(responseObj: any): Record<string, string | null> {
  const output: Record<string, string | null> = {};
  if (!responseObj || typeof responseObj !== "object") return output;

  for (const [srcKey, targetKey] of KIE_STEM_KEY_MAP) {
    const val = responseObj[srcKey];
    if (typeof val === "string" && val.trim() && !output[targetKey]) {
      output[targetKey] = val.trim();
    }
  }

  if (Array.isArray(responseObj.originData)) {
    for (const item of responseObj.originData) {
      const url = typeof item?.audio_url === "string" ? item.audio_url.trim() : "";
      if (!url) continue;
      const rawName = String(item?.stem_type_group_name || item?.name || "").toLowerCase().trim();
      const key = rawName === "instrumental"
        ? "other"
        : rawName.replace(/[^a-z0-9]+/g, "_").replace(/^_|_$/g, "") || "other";
      if (!output[key]) output[key] = url;
    }
  }

  return output;
}

export function buildVocalRemoverTracks(
  output: Record<string, string | null> | null | undefined,
  mode: VocalRemoverMode,
  validateUrl: (raw: string) => URL,
): VocalRemoverTrack[] {
  if (!output || typeof output !== "object") return [];
  const preferredOrder = mode === "separate_vocal"
    ? ["vocals", "other"]
    : [
        "vocals",
        "drums",
        "bass",
        "guitar",
        "piano",
        "other",
        "backing_vocals",
        "keyboard",
        "percussion",
        "strings",
        "synth",
        "fx",
        "brass",
        "woodwinds",
      ];
  const extraKeys = Object.keys(output).filter((k) => !preferredOrder.includes(k));
  const order = mode === "separate_vocal" ? preferredOrder : [...preferredOrder, ...extraKeys];

  return order.flatMap((id) => {
    const value = output[id];
    if (typeof value !== "string" || !value) return [];
    const title =
      id === "other" && mode === "split_stem"
        ? "Other Instruments"
        : TRACK_TITLES[id] || id;
    try {
      return [{ id, title, url: validateUrl(value).toString() }];
    } catch {
      return [];
    }
  });
}
