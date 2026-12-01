import type { VocabularySense, VocabularyWord } from "@shared/types/vocabulary";

const isGeneratedExample = (example: string, word: string) => {
    const escapedWord = word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    return new RegExp(`^Example:\\s*${escapedWord}[.!?]?$`, "i").test(example.trim());
};

type VocabularySenseSource =
    Pick<VocabularyWord, "Word" | "Senses" | "PartOfSpeech" | "Meaning" | "Translation" | "Example" | "ExampleTranslation">
    & Partial<Pick<VocabularyWord, "_id" | "TopicID" | "IsActive">>;

export const getVocabularySenses = (word: VocabularySenseSource): VocabularySense[] => {
    const senses = word.Senses?.length
        ? word.Senses
        : [{
            PartOfSpeech: word.PartOfSpeech,
            Meaning: word.Meaning,
            Translation: word.Translation,
            Example: word.Example,
            ExampleTranslation: word.ExampleTranslation,
        }];

    return senses
        .filter((sense) => sense.Meaning?.trim())
        .map((sense) => ({
            ...sense,
            PartOfSpeech: sense.PartOfSpeech || "",
            Meaning: sense.Meaning || "",
            Translation: sense.Translation || "",
            Example: sense.Example && isGeneratedExample(sense.Example, word.Word) ? "" : sense.Example || "",
            ExampleTranslation: sense.ExampleTranslation || "",
        }));
};
