import { expect, it } from "vitest";
import { defaultContent } from "@/lib/default-content";
import { contentSchema } from "@/lib/models";

it.each(["normal", "christmas", "tet"])(
  "preserves custom content from legacy %s versions without seasonal options",
  (season) => {
    const draft = {
      ...defaultContent,
      profile: { ...defaultContent.profile, name: "Saved draft" },
    };
    const legacy = { ...draft, settings: { season, effects: true } };
    expect(contentSchema.parse(legacy)).toEqual(draft);
    expect(contentSchema.parse(draft)).toEqual(draft);
  },
);
