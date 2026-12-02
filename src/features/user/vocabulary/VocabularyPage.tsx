import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { FaArrowLeft, FaBookmark, FaCheck, FaLanguage, FaPause, FaPlay, FaSearch } from "react-icons/fa";
import axios from "axios";
import {
    getSavedVocabulary,
    getVocabularyTopics,
    getVocabularyWordPage,
    removeSavedVocabulary,
    saveExternalVocabularyWord,
    saveVocabularyWord,
    searchExternalVocabulary,
    translateVocabulary,
    updateSavedVocabulary,
} from "@shared/services/vocabulary.service";
import type { SavedVocabulary, VocabularyLookupResult, VocabularyPageResult, VocabularyPronunciation, VocabularyPronunciationGroup, VocabularySense, VocabularyTopic, VocabularyTranslation, VocabularyWord } from "@shared/types/vocabulary";
import { getVocabularySenses } from "../../../shared/utils/vocabulary";
import ListPagination from "../../../shared/components/common/ListPagination";
import "./VocabularyPage.css";
import UtilityPageHeader from "../../../shared/components/learning/UtilityPageHeader";
import { FaBook } from "react-icons/fa";

/* eslint-disable react-hooks/set-state-in-effect */

const pageSize = 50;

const getErrorMessage = (error: unknown, fallback: string) =>
    axios.isAxiosError<{ message?: string }>(error)
        ? error.response?.data?.message || fallback
        : error instanceof Error ? error.message : fallback;

type VocabularyCardWord = VocabularyWord | VocabularyLookupResult;

const partOfSpeechTranslations: Record<string, string> = {
    noun: "Danh từ",
    verb: "Động từ",
    adjective: "Tính từ",
    adverb: "Trạng từ",
    preposition: "Giới từ",
    conjunction: "Liên từ",
    interjection: "Thán từ",
    pronoun: "Đại từ",
    determiner: "Từ hạn định",
    auxiliary: "Trợ động từ",
};

function getPartOfSpeechLabel(partOfSpeech: string) {
    const translation = partOfSpeechTranslations[partOfSpeech.toLocaleLowerCase("en")];
    return translation ? `${partOfSpeech} — ${translation}` : partOfSpeech || "Chưa xác định từ loại";
}

function getDisplayedSenses(word: VocabularyCardWord, translatedSenses?: VocabularyTranslation["senses"]) {
    const storedSenses = getVocabularySenses(word);
    if (!storedSenses.length) return translatedSenses || [];

    const keyOf = (sense: { PartOfSpeech: string; Meaning: string }) =>
        `${sense.PartOfSpeech.trim().toLocaleLowerCase("en")}|${sense.Meaning.trim().toLocaleLowerCase("en").replace(/\s+/g, " ")}`;
    const translatedByKey = new Map((translatedSenses || []).map((sense) => [keyOf(sense), sense]));
    const storedKeys = new Set(storedSenses.map(keyOf));
    const merged = storedSenses.map((sense) => {
        const translated = translatedByKey.get(keyOf(sense));
        return {
            ...sense,
            Translation: sense.Translation || sense.VietnameseMeaning || translated?.Translation || translated?.VietnameseMeaning || "",
            VietnameseMeaning: sense.VietnameseMeaning || sense.Translation || translated?.VietnameseMeaning || translated?.Translation || "",
            ExampleTranslation: sense.ExampleTranslation || translated?.ExampleTranslation || "",
        };
    });

    for (const sense of translatedSenses || []) {
        const key = keyOf(sense);
        if (!sense.Meaning.trim() || storedKeys.has(key)) continue;
        storedKeys.add(key);
        merged.push({
            ...sense,
            Translation: sense.Translation || sense.VietnameseMeaning || "",
            VietnameseMeaning: sense.VietnameseMeaning || sense.Translation || "",
            ExampleTranslation: sense.ExampleTranslation || "",
        });
    }

    return merged;
}

type AudioStatus = "idle" | "loading" | "playing" | "error";
type AudioPlayback = { key: string; status: AudioStatus };

function getDictionaryGroups(word: VocabularyCardWord): VocabularyPronunciationGroup[] {
    if ("PronunciationGroups" in word && Array.isArray(word.PronunciationGroups) && word.PronunciationGroups.length) {
        const groups = word.PronunciationGroups
            .filter((group) => group && typeof group === "object")
            .map((group, index): VocabularyPronunciationGroup => ({
                EntryIndex: Number.isInteger(group.EntryIndex) ? group.EntryIndex : index,
                Scope: group.Scope === "word" ? "word" : "entry",
                AssociationStatus: group.AssociationStatus === "entry" ? "entry" : "unavailable",
                Pronunciations: (Array.isArray(group.Pronunciations) ? group.Pronunciations : [])
                    .filter((item) => item && typeof item === "object")
                    .map((item) => ({
                        Text: typeof item.Text === "string" ? item.Text : "",
                        Audio: typeof item.Audio === "string" ? item.Audio : "",
                        ResolvedAudio: typeof item.ResolvedAudio === "string" ? item.ResolvedAudio : "",
                        AudioStatus: item.AudioStatus === "available" || item.AudioStatus === "unavailable" ? item.AudioStatus : undefined,
                        AudioMimeType: typeof item.AudioMimeType === "string" ? item.AudioMimeType : "",
                        AudioAttribution: typeof item.AudioAttribution === "string" ? item.AudioAttribution : "",
                        AudioLicense: {
                            Name: typeof item.AudioLicense?.Name === "string" ? item.AudioLicense.Name : "",
                            URL: typeof item.AudioLicense?.URL === "string" ? item.AudioLicense.URL : "",
                        },
                        Region: item.Region === "UK" || item.Region === "US" ? item.Region : "",
                        SourceURL: typeof item.SourceURL === "string" ? item.SourceURL : "",
                        License: {
                            Name: typeof item.License?.Name === "string" ? item.License.Name : "",
                            URL: typeof item.License?.URL === "string" ? item.License.URL : "",
                        },
                    })),
                Senses: (Array.isArray(group.Senses) ? group.Senses : [])
                    .filter((sense) => sense && typeof sense.Meaning === "string"),
                SourceURLs: (Array.isArray(group.SourceURLs) ? group.SourceURLs : [])
                    .filter((url): url is string => typeof url === "string"),
                Licenses: (Array.isArray(group.Licenses) ? group.Licenses : [])
                    .filter((license) => license && typeof license.Name === "string" && typeof license.URL === "string"),
            }));
        if (groups.length) return groups;
    }

    const pronunciation = word.Pronunciation?.trim() || "";
    const legacyPronunciations: VocabularyPronunciation[] = [
        ...(word.IPAUK?.trim() || word.AudioUK?.trim()
            ? [{ Text: word.IPAUK?.trim() || pronunciation, Audio: word.AudioUK?.trim() || "", Region: "UK" as const, SourceURL: "", License: { Name: "", URL: "" } }]
            : []),
        ...(word.IPAUS?.trim() || word.AudioUS?.trim()
            ? [{ Text: word.IPAUS?.trim() || pronunciation, Audio: word.AudioUS?.trim() || "", Region: "US" as const, SourceURL: "", License: { Name: "", URL: "" } }]
            : []),
    ];
    if (pronunciation && !legacyPronunciations.some((item) => item.Text === pronunciation)) {
        legacyPronunciations.push({
            Text: pronunciation,
            Audio: "",
            Region: "",
            SourceURL: "",
            License: { Name: "", URL: "" },
        });
    }
    return [{
        EntryIndex: 0,
        Scope: "entry",
        AssociationStatus: "unavailable",
        Pronunciations: legacyPronunciations,
        Senses: "Senses" in word && Array.isArray(word.Senses) ? word.Senses : getVocabularySenses(word),
        SourceURLs: [],
        Licenses: [],
    }];
}

function mergeSenseTranslations(senses: VocabularySense[], translatedSenses?: VocabularyTranslation["senses"]) {
    const keyOf = (sense: VocabularySense) =>
        `${sense.PartOfSpeech.trim().toLocaleLowerCase("en")}|${sense.Meaning.trim().toLocaleLowerCase("en").replace(/\s+/g, " ")}`;
    const translatedByKey = new Map((translatedSenses || []).map((sense) => [keyOf(sense), sense]));
    return senses.map((sense) => {
        const translated = translatedByKey.get(keyOf(sense));
        return {
            ...sense,
            Translation: sense.Translation || sense.VietnameseMeaning || translated?.Translation || translated?.VietnameseMeaning || "",
            VietnameseMeaning: sense.VietnameseMeaning || sense.Translation || translated?.VietnameseMeaning || translated?.Translation || "",
            Example: sense.Example || translated?.Example || "",
            Examples: sense.Examples?.length ? sense.Examples : translated?.Examples || (sense.Example ? [sense.Example] : []),
            ExampleTranslation: sense.ExampleTranslation || translated?.ExampleTranslation || "",
            Synonyms: [...new Set([...(sense.Synonyms || []), ...(translated?.Synonyms || [])])],
            Antonyms: [...new Set([...(sense.Antonyms || []), ...(translated?.Antonyms || [])])],
        };
    });
}

function groupSensesByPartOfSpeech(senses: VocabularySense[]) {
    return senses.reduce<Array<{ partOfSpeech: string; items: Array<{ sense: VocabularySense; number: number }> }>>(
        (groups, sense, index) => {
            const partOfSpeech = sense.PartOfSpeech?.trim() || "Chưa xác định từ loại";
            let group = groups.find((item) => item.partOfSpeech.toLocaleLowerCase("en") === partOfSpeech.toLocaleLowerCase("en"));
            if (!group) {
                group = { partOfSpeech, items: [] };
                groups.push(group);
            }
            group.items.push({ sense, number: index + 1 });
            return groups;
        },
        []
    );
}

type WordCardProps = {
    word: VocabularyCardWord;
    saved?: SavedVocabulary;
    onSave: () => void;
    onTranslate: () => void;
    translation?: VocabularyTranslation;
    onNote: (item: SavedVocabulary) => void;
    onToggleLearned: (item: SavedVocabulary) => void;
    audioPlayback: AudioPlayback;
    onPlayPronunciation: (url: string, key: string, mimeType: string) => void;
};

function WordCard({
    word,
    saved,
    onSave,
    onTranslate,
    translation,
    onNote,
    onToggleLearned,
    audioPlayback,
    onPlayPronunciation,
}: WordCardProps) {
    const isDictionaryResult = "warnings" in word;
    const topicName = isDictionaryResult
        ? word.Source?.Provider || "Từ điển bên ngoài"
        : typeof word.TopicID === "string" ? "Từ điển bên ngoài" : word.TopicID?.Name ?? "Từ vựng IELTS";
    const pronunciationGroups = isDictionaryResult ? getDictionaryGroups(word) : [];
    const displayedGroups = pronunciationGroups.map((group) => ({
        ...group,
        Senses: mergeSenseTranslations(group.Senses, translation?.senses),
    }));
    const senses = isDictionaryResult
        ? displayedGroups.flatMap((group) => group.Senses)
        : getDisplayedSenses(word, translation?.senses);
    const groupedSenses = groupSensesByPartOfSpeech(senses);

    return (
        <article className={`vocab-card ${isDictionaryResult ? "dictionary-card" : ""}`}>
            <div className="vocab-card-top">
                <div className="dictionary-overview-source">
                    <span className="vocab-topic">{topicName}</span>
                    {isDictionaryResult && word.Source?.URL && <a href={word.Source.URL} target="_blank" rel="noreferrer">Nguồn từ điển</a>}
                </div>
                <button className={`bookmark-button ${saved ? "saved" : ""}`} onClick={onSave} title={saved ? "Bỏ lưu" : "Lưu từ"} aria-label={saved ? "Bỏ lưu từ" : "Lưu từ"}>
                    <FaBookmark />
                </button>
            </div>
            <header className="vocab-word-heading">
                <h2>{word.Word}</h2>
                {isDictionaryResult && <p>
                    {senses.length} nghĩa
                    {groupedSenses.length > 0 && ` · ${groupedSenses.length} loại từ`}
                </p>}
            </header>
            {isDictionaryResult ? (
                <>
                    <div className="dictionary-pronunciation-groups">
                        {displayedGroups.map((group, groupIndex) => {
                            const sensesByPartOfSpeech = groupSensesByPartOfSpeech(group.Senses);
                            const regionCounts = {
                                UK: group.Pronunciations.filter((item) => item.Region === "UK").length,
                                US: group.Pronunciations.filter((item) => item.Region === "US").length,
                            };
                            const regionIndexes = { UK: 0, US: 0 };

                            return (
                                <section className="dictionary-pronunciation-group" key={`entry-${group.EntryIndex}`}>
                                    <header className="dictionary-pronunciation-group-heading">
                                        <strong>{group.Scope === "word"
                                            ? "Phát âm cấp từ"
                                            : group.Pronunciations.length ? `Nhóm phát âm ${groupIndex + 1}` : `Nhóm nghĩa ${groupIndex + 1} · chưa có phát âm`}</strong>
                                        {group.Pronunciations.length > 1 && <span>{group.Pronunciations.length} biến thể</span>}
                                    </header>
                                    {group.Pronunciations.length
                                        ? <div className="dictionary-pronunciation-variants">
                                            {group.Pronunciations.map((item, pronunciationIndex) => {
                                                if (item.Region) regionIndexes[item.Region] += 1;
                                                const label = item.Region
                                                    ? regionCounts[item.Region] > 1 ? `${item.Region} ${regionIndexes[item.Region]}` : item.Region
                                                    : `Biến thể ${pronunciationIndex + 1}`;
                                                const audioKey = `${word.Word}:${group.EntryIndex}:${pronunciationIndex}`;
                                                const audioStatus = audioPlayback.key === audioKey ? audioPlayback.status : "idle";
                                                let audioUrl = "";
                                                try {
                                                    const candidate = new URL(item.ResolvedAudio || (item.AudioStatus === undefined ? item.Audio : ""));
                                                    if (candidate.protocol === "https:") audioUrl = candidate.href;
                                                } catch {
                                                    audioUrl = "";
                                                }

                                                return (
                                                    <div className="dictionary-pronunciation-variant" key={`${item.Text}-${item.Audio}-${pronunciationIndex}`}>
                                                        <span className={`dictionary-ipa-label region-${item.Region.toLowerCase()}`}>{label}</span>
                                                        <span className="dictionary-ipa-text">
                                                            {item.Text ? `/${item.Text.replace(/^\/+|\/+$/g, "")}/` : "Chưa có IPA"}
                                                        </span>
                                                        {audioUrl
                                                            ? <button
                                                                className="dictionary-audio-button"
                                                                type="button"
                                                                onClick={() => onPlayPronunciation(audioUrl, audioKey, item.AudioMimeType || "")}
                                                                aria-label={`${audioStatus === "playing" ? "Tạm dừng" : "Nghe"} audio ${label} cho ${word.Word}`}
                                                                aria-busy={audioStatus === "loading"}
                                                            >
                                                                {audioStatus === "playing" ? <FaPause /> : <FaPlay />}
                                                                {audioStatus === "loading" ? "Đang tải..." : audioStatus === "playing" ? "Tạm dừng" : audioStatus === "error" ? "Thử lại" : "Nghe"}
                                                            </button>
                                                            : <span className="dictionary-audio-unavailable">Chưa có audio</span>}
                                                        {audioStatus === "error" && <span className="dictionary-audio-error" role="alert">Không thể phát audio này.</span>}
                                                        {(item.SourceURL || item.License.Name || item.AudioLicense?.Name || item.AudioAttribution) && <div className="dictionary-pronunciation-meta">
                                                            {item.SourceURL && <a href={item.SourceURL} target="_blank" rel="noreferrer">Nguồn phát âm</a>}
                                                            {item.License.Name && (item.License.URL
                                                                ? <a href={item.License.URL} target="_blank" rel="noreferrer">{item.License.Name}</a>
                                                                : <span>{item.License.Name}</span>)}
                                                            {item.AudioLicense?.Name && (item.AudioLicense.URL
                                                                ? <a href={item.AudioLicense.URL} target="_blank" rel="noreferrer">{item.AudioLicense.Name}</a>
                                                                : <span>{item.AudioLicense.Name}</span>)}
                                                            {item.AudioAttribution && <span>{item.AudioAttribution}</span>}
                                                        </div>}
                                                    </div>
                                                );
                                            })}
                                        </div>
                                        : <p className="dictionary-association-note">API không cung cấp IPA hoặc audio cho nhóm nghĩa này.</p>}
                                    {group.Scope === "word" && <p className="dictionary-association-note">
                                        {(["UK", "US"] as const).map((region) => {
                                            const items = group.Pronunciations.filter((item) => item.Region === region);
                                            const hasIPA = items.some((item) => Boolean(item.Text.trim()));
                                            const hasAudio = items.some((item) =>
                                                item.AudioStatus === "available" && Boolean(item.ResolvedAudio),
                                            );
                                            return <span key={region}>{region}: IPA {hasIPA ? "có" : "chưa có dữ liệu"} · audio {hasAudio ? "có" : "chưa có dữ liệu"}{region === "UK" ? " | " : ""}</span>;
                                        })}
                                    </p>}
                                    {group.AssociationStatus === "unavailable"
                                        ? <p className="dictionary-association-note">API không cung cấp đủ thông tin để liên kết chính xác các nghĩa với cách phát âm.</p>
                                        : group.Pronunciations.length > 1 && <p className="dictionary-association-note">API gắn các nghĩa với cùng một mục kết quả nhưng không chỉ rõ từng nghĩa thuộc biến thể IPA nào; các nghĩa được giữ nguyên trong nhóm này.</p>}
                                    {group.Senses.length > 0 && <div className="dictionary-senses">
                                        {sensesByPartOfSpeech.length > 0
                                            ? sensesByPartOfSpeech.map((partOfSpeechGroup) => (
                                                <section className="dictionary-pos-group" key={`${group.EntryIndex}-${partOfSpeechGroup.partOfSpeech}`}>
                                                    <h3>{getPartOfSpeechLabel(partOfSpeechGroup.partOfSpeech)}</h3>
                                                    {partOfSpeechGroup.items.map(({ sense, number }) => (
                                                        <article className="dictionary-definition" key={`${group.EntryIndex}-${partOfSpeechGroup.partOfSpeech}-${number}`}>
                                                            <span className="dictionary-definition-number">{number}</span>
                                                            <div>
                                                                <p className="dictionary-definition-text">{sense.Meaning}</p>
                                                                <p className="translation"><b>Dịch nghĩa:</b> {sense.VietnameseMeaning || sense.Translation || "Chưa có bản dịch tiếng Việt."}</p>
                                                                {(sense.Synonyms?.length || sense.Antonyms?.length) ? <div className="dictionary-related-words">
                                                                    {Boolean(sense.Synonyms?.length) && <p><b>Đồng nghĩa:</b> {sense.Synonyms?.join(", ")}</p>}
                                                                    {Boolean(sense.Antonyms?.length) && <p><b>Trái nghĩa:</b> {sense.Antonyms?.join(", ")}</p>}
                                                                </div> : null}
                                                                {(sense.Examples?.length ? sense.Examples : sense.Example ? [sense.Example] : []).map((example, exampleIndex) => (
                                                                    <blockquote className="example" key={`${group.EntryIndex}-${number}-example-${exampleIndex}`}>
                                                                        <span>“{example}”</span>
                                                                        {exampleIndex === 0 && sense.ExampleTranslation && <small>{sense.ExampleTranslation}</small>}
                                                                    </blockquote>
                                                                ))}
                                                                {!sense.Examples?.length && !sense.Example && <p className="vocab-source-note">Nguồn từ điển chưa cung cấp ví dụ cho nghĩa này.</p>}
                                                            </div>
                                                        </article>
                                                    ))}
                                                </section>
                                            ))
                                            : <p className="vocab-source-note">Từ điển chưa cung cấp định nghĩa cho mục này.</p>}
                                    </div>}
                                    {(group.SourceURLs.length > 0 || group.Licenses.length > 0) && <footer className="dictionary-group-sources">
                                        <strong>Nguồn và giấy phép của nhóm</strong>
                                        {group.SourceURLs.map((url, index) => <a key={`${url}-${index}`} href={url} target="_blank" rel="noreferrer">{url}</a>)}
                                        {group.Licenses.map((license, index) => (
                                            <span key={`${license.Name}-${license.URL}-${index}`}>
                                                {license.URL
                                                    ? <a href={license.URL} target="_blank" rel="noreferrer">{license.Name || license.URL}</a>
                                                    : license.Name}
                                            </span>
                                        ))}
                                    </footer>}
                                </section>
                            );
                        })}
                    </div>
                    {word.warnings.length > 0 && <ul className="dictionary-warnings">
                        {word.warnings.map((warning, index) => <li key={`${warning}-${index}`}>{warning}</li>)}
                    </ul>}
                </>
            ) : (
                <>
                    {word.Pronunciation && <div className="pronunciation">/{word.Pronunciation.replace(/^\/+|\/+$/g, "")}/</div>}
                    <div className="sense-list">
                        {senses.map((sense, index) => (
                            <div className="sense-item" key={`${word.Word}-${index}`}>
                                <div className="vocab-meta"><span>{index + 1}</span>{sense.PartOfSpeech && <span>{sense.PartOfSpeech}</span>}</div>
                                <p><b>Định nghĩa:</b> {sense.Meaning}</p>
                                <p className="translation"><b>Dịch nghĩa:</b> {sense.Translation || "Chưa có bản dịch tiếng Việt."}</p>
                                {sense.Example
                                    ? <div className="example"><b>Ví dụ:</b> “{sense.Example}”<small>{sense.ExampleTranslation || "Chưa có bản dịch ví dụ."}</small></div>
                                    : <p className="vocab-source-note">Nguồn từ điển không cung cấp ví dụ cho nghĩa này.</p>}
                            </div>
                        ))}
                    </div>
                </>
            )}
            <div className="vocab-actions">
                <button type="button" onClick={onTranslate}><FaLanguage /> Tra lại từ điển</button>
                {saved && <button type="button" onClick={() => onNote(saved)}>Ghi chú</button>}
                {saved && <button type="button" className={saved.IsLearned ? "learned" : ""} onClick={() => onToggleLearned(saved)}>
                    {saved.IsLearned ? <FaCheck /> : null}{saved.IsLearned ? "Đã học" : "Đánh dấu đã học"}
                </button>}
            </div>
            {saved?.Note && <p className="vocab-saved-note"><b>Ghi chú của bạn:</b> {saved.Note}</p>}
            {translation && <div className="ai-translation"><b>Kết quả tra cứu mới</b><p>{translation.translation || "Chưa có bản dịch từ điển cho từ này."}</p></div>}
        </article>
    );
}

function VocabularyPage() {
    const [topics, setTopics] = useState<VocabularyTopic[]>([]);
    const [wordPageResult, setWordPageResult] = useState<VocabularyPageResult<VocabularyWord> | null>(null);
    const [saved, setSaved] = useState<SavedVocabulary[]>([]);
    const [topicId, setTopicId] = useState("");
    const [search, setSearch] = useState("");
    const [wordPage, setWordPage] = useState(1);
    const [savedPage, setSavedPage] = useState(1);
    const [tab, setTab] = useState<"topics" | "saved">("topics");
    const [translation, setTranslation] = useState<Record<string, VocabularyTranslation>>({});
    const [externalWord, setExternalWord] = useState<VocabularyLookupResult | null>(null);
    const [loading, setLoading] = useState(true);
    const [loadingSaved, setLoadingSaved] = useState(false);
    const [searching, setSearching] = useState(false);
    const [error, setError] = useState("");
    const [savedError, setSavedError] = useState("");
    const [editingNote, setEditingNote] = useState<SavedVocabulary | null>(null);
    const [noteDraft, setNoteDraft] = useState("");
    const [savingNote, setSavingNote] = useState(false);
    const pronunciationAudioRef = useRef<HTMLAudioElement>(null);
    const [audioPlayback, setAudioPlayback] = useState<AudioPlayback>({ key: "", status: "idle" });

    const stopPronunciation = useCallback(() => {
        const audio = pronunciationAudioRef.current;
        if (audio) {
            audio.pause();
            audio.removeAttribute("src");
            audio.load();
            delete audio.dataset.playbackKey;
        }
        setAudioPlayback({ key: "", status: "idle" });
    }, []);

    const playPronunciation = useCallback((url: string, key: string, mimeType: string) => {
        const audio = pronunciationAudioRef.current;
        if (!audio) return;
        if (audio.dataset.playbackKey === key && !audio.paused) {
            audio.pause();
            audio.currentTime = 0;
            setAudioPlayback({ key, status: "idle" });
            return;
        }

        audio.pause();
        audio.removeAttribute("src");
        audio.load();
        audio.dataset.playbackKey = key;
        const supportedMimeType = mimeType.toLowerCase() === "application/ogg" ? "audio/ogg" : mimeType;
        if (supportedMimeType && audio.canPlayType(supportedMimeType) === "") {
            setAudioPlayback({ key, status: "error" });
            return;
        }
        setAudioPlayback({ key, status: "loading" });
        audio.src = url;
        void audio.play().catch(() => {
            setAudioPlayback({ key, status: "error" });
            audio.pause();
            audio.removeAttribute("src");
            audio.load();
        });
    }, []);

    useEffect(() => {
        const audio = pronunciationAudioRef.current;
        if (!audio) return;
        const setCurrentStatus = (status: AudioStatus) => {
            const key = audio.dataset.playbackKey;
            if (key) setAudioPlayback({ key, status });
        };
        const onWaiting = () => setCurrentStatus("loading");
        const onPlaying = () => setCurrentStatus("playing");
        const onEnded = () => {
            const key = audio.dataset.playbackKey;
            audio.removeAttribute("src");
            audio.load();
            delete audio.dataset.playbackKey;
            if (key) setAudioPlayback({ key, status: "idle" });
        };
        const onError = () => {
            setCurrentStatus("error");
            audio.pause();
            audio.removeAttribute("src");
            audio.load();
        };

        audio.addEventListener("waiting", onWaiting);
        audio.addEventListener("playing", onPlaying);
        audio.addEventListener("ended", onEnded);
        audio.addEventListener("error", onError);
        return () => {
            audio.removeEventListener("waiting", onWaiting);
            audio.removeEventListener("playing", onPlaying);
            audio.removeEventListener("ended", onEnded);
            audio.removeEventListener("error", onError);
            audio.pause();
            audio.removeAttribute("src");
            audio.load();
        };
    }, []);

    useEffect(() => {
        let active = true;
        setLoading(true);
        getVocabularyTopics()
            .then((topicData) => { if (active) setTopics(topicData); })
            .catch((reason: unknown) => { if (active) setError(getErrorMessage(reason, "Không thể tải danh sách chủ đề.")); })
            .finally(() => { if (active) setLoading(false); });
        getSavedVocabulary()
            .then((savedData) => { if (active) { setSaved(savedData); setSavedError(""); } })
            .catch((reason: unknown) => { if (active) setSavedError(getErrorMessage(reason, "Không thể tải trạng thái từ đã lưu.")); });
        return () => { active = false; };
    }, []);

    useEffect(() => {
        if (tab !== "topics" || !topicId) return;
        let active = true;
        const timer = window.setTimeout(() => {
            setLoading(true);
            setError("");
            getVocabularyWordPage({ topicId, search: search.trim() || undefined, page: wordPage, limit: pageSize })
                .then((result) => { if (active) setWordPageResult(result); })
                .catch((reason: unknown) => { if (active) setError(getErrorMessage(reason, "Không thể tải từ vựng trong chủ đề.")); })
                .finally(() => { if (active) setLoading(false); });
        }, 220);
        return () => {
            active = false;
            window.clearTimeout(timer);
        };
    }, [tab, topicId, search, wordPage]);

    useEffect(() => {
        if (tab !== "saved") return;
        let active = true;
        setLoadingSaved(true);
        setSavedError("");
        getSavedVocabulary()
            .then((items) => { if (active) setSaved(items); })
            .catch((reason: unknown) => { if (active) setSavedError(getErrorMessage(reason, "Không thể tải danh sách từ đã lưu.")); })
            .finally(() => { if (active) setLoadingSaved(false); });
        return () => { active = false; };
    }, [tab]);

    const visibleSaved = useMemo(() => saved.filter((item) => {
        if (!item.WordID) return false;
        const query = search.toLocaleLowerCase("vi");
        return !query || item.WordID.Word.toLocaleLowerCase("vi").includes(query)
            || getVocabularySenses(item.WordID).some((sense) =>
                `${sense.Translation} ${sense.Meaning}`.toLocaleLowerCase("vi").includes(query)
            );
    }), [saved, search]);
    const savedById = useMemo(
        () => new Map(saved.filter((item) => item.WordID).map((item) => [item.WordID._id, item])),
        [saved]
    );
    const savedPageCount = Math.max(1, Math.ceil(visibleSaved.length / pageSize));
    const currentSavedPage = Math.min(savedPage, savedPageCount);
    const visibleSavedPage = visibleSaved.slice((currentSavedPage - 1) * pageSize, currentSavedPage * pageSize);

    const chooseTopic = (id: string) => {
        stopPronunciation();
        setExternalWord(null);
        setSearch("");
        setWordPage(1);
        setWordPageResult(null);
        setLoading(true);
        setTopicId(id);
        setTab("topics");
    };

    const save = async (word: VocabularyCardWord) => {
        try {
            const wordId = "_id" in word ? word._id : undefined;
            const existing = wordId ? savedById.get(wordId) : saved.find((item) => item.WordID?.Word.toLowerCase() === word.Word.toLowerCase());
            if (existing) {
                await removeSavedVocabulary(existing.WordID._id);
                setSaved((items) => items.filter((item) => item._id !== existing._id));
            } else {
                const item = wordId ? await saveVocabularyWord(wordId) : await saveExternalVocabularyWord(word.Word);
                setSaved((items) => [item, ...items.filter((current) => current._id !== item._id)]);
            }
            setError("");
        } catch (reason) {
            setError(getErrorMessage(reason, "Không thể cập nhật danh sách từ đã lưu."));
        }
    };

    const translate = async (word: VocabularyCardWord) => {
        try {
            const result = await translateVocabulary(word.Word, word.Meaning);
            const wordId = "_id" in word ? word._id : undefined;
            setTranslation((items) => ({ ...items, [wordId || word.Word]: result }));
        } catch (reason) {
            setError(getErrorMessage(reason, "Không thể tra cứu từ này lúc này."));
        }
    };

    const searchOutside = async () => {
        if (!search.trim()) return;
        stopPronunciation();
        setSearching(true);
        setError("");
        setExternalWord(null);
        try {
            setExternalWord(await searchExternalVocabulary(search.trim()));
        } catch (reason) {
            setExternalWord(null);
            setError(getErrorMessage(reason, "Không tìm thấy từ trong từ điển bên ngoài."));
        } finally {
            setSearching(false);
        }
    };

    const saveNote = async () => {
        if (!editingNote || savingNote) return;
        setSavingNote(true);
        setError("");
        try {
            const result = await updateSavedVocabulary(editingNote.WordID._id, { Note: noteDraft });
            setSaved((items) => items.map((item) => item._id === editingNote._id ? result : item));
            setEditingNote(null);
        } catch (reason) {
            setError(getErrorMessage(reason, "Không thể lưu ghi chú."));
        } finally {
            setSavingNote(false);
        }
    };

    const toggleLearned = async (item: SavedVocabulary) => {
        try {
            const result = await updateSavedVocabulary(item.WordID._id, { IsLearned: !item.IsLearned });
            setSaved((items) => items.map((current) => current._id === item._id ? result : current));
        } catch (reason) {
            setError(getErrorMessage(reason, "Không thể cập nhật trạng thái học từ."));
        }
    };

    const listWords = wordPageResult?.items || [];
    const savedWordCard = (word: VocabularyCardWord) => {
        const wordId = "_id" in word ? word._id : undefined;
        const savedItem = (wordId && savedById.get(wordId))
            || saved.find((item) => item.WordID?.Word.toLowerCase() === word.Word.toLowerCase());
        return (
            <WordCard
                key={wordId || word.Word}
                word={word}
                saved={savedItem}
                onSave={() => void save(word)}
                onTranslate={() => void translate(word)}
                translation={translation[wordId || word.Word]}
                onNote={(item) => { setEditingNote(item); setNoteDraft(item.Note); }}
                onToggleLearned={(item) => void toggleLearned(item)}
                audioPlayback={audioPlayback}
                onPlayPronunciation={playPronunciation}
            />
        );
    };

    return (
        <main className="vocab-page">
            <audio ref={pronunciationAudioRef} hidden preload="none" aria-hidden="true" />
            <UtilityPageHeader
                eyebrow="Từ vựng IELTS"
                title="Học từ vựng theo chủ đề"
                description="Học đủ các nghĩa từ nguồn tra cứu, lưu lại từ cần nhớ và tự đánh dấu tiến độ."
                icon={<FaBook />}
            />
            <div className="vocab-toolbar">
                <div className="vocab-search">
                    <FaSearch aria-hidden="true" />
                    <input
                        aria-label="Tìm từ vựng"
                        value={search}
                        onChange={(event) => { setSearch(event.target.value); setWordPage(1); setSavedPage(1); setLoading(Boolean(topicId)); }}
                        onKeyDown={(event) => { if (event.key === "Enter") void searchOutside(); }}
                        placeholder={tab === "saved" ? "Tìm trong từ đã lưu..." : "Lọc từ trong chủ đề hoặc nhập từ để tra..."}
                    />
                    <button type="button" onClick={() => void searchOutside()} disabled={searching}>
                        {searching ? "Đang tra..." : "Tra từ ngoài"}
                    </button>
                </div>
                <div className="vocab-tabs">
                    <button className={tab === "topics" ? "active" : ""} onClick={() => { stopPronunciation(); setTab("topics"); setTopicId(""); setSearch(""); }}>Chủ đề</button>
                    <button className={tab === "saved" ? "active" : ""} onClick={() => { stopPronunciation(); setTab("saved"); setSearch(""); setSavedPage(1); }}>
                        <FaBookmark /> Từ đã lưu ({saved.length})
                    </button>
                </div>
            </div>
            {error && <div className="vocab-error" role="alert">{error}</div>}
            {savedError && <div className="vocab-error" role="alert">{savedError}</div>}

            {tab === "topics" && !topicId && !externalWord && (loading
                ? <div className="vocab-empty">Đang tải chủ đề...</div>
                : <div className="topic-card-grid">{topics.map((topic) => (
                    <button className="topic-card" key={topic._id} onClick={() => chooseTopic(topic._id)}>
                        <span>CHỦ ĐỀ</span>
                        <h2>{topic.Name}</h2>
                        <p>{topic.Description || "Học các từ vựng IELTS theo chủ đề này."}</p>
                        <strong>{topic.WordCount ?? 0} từ <span aria-hidden="true">→</span></strong>
                    </button>
                ))}</div>)}

            {tab === "topics" && (topicId || externalWord || searching) && <>
                {(topicId || externalWord) && <button className="back-topic" onClick={() => { stopPronunciation(); setTopicId(""); setExternalWord(null); setSearch(""); }}>
                    <FaArrowLeft /> Tất cả chủ đề
                </button>}
                {searching && <div className="vocab-empty dictionary-loading" role="status">Đang tra “{search.trim()}” trong từ điển...</div>}
                {externalWord && <section className="external-result" aria-live="polite">
                    <h2>Kết quả tra từ điển</h2>
                    <p className="dictionary-result-intro">Các định nghĩa, bản dịch, ví dụ và thông tin nguồn được hiển thị theo dữ liệu từ điển hiện có.</p>
                    {savedWordCard(externalWord)}
                </section>}
                {!externalWord && (loading
                    ? <div className="vocab-empty">Đang tải từ vựng...</div>
                    : listWords.length
                        ? <>
                            <div className="vocab-grid">{listWords.map(savedWordCard)}</div>
                            <ListPagination total={wordPageResult?.total || 0} page={wordPage} pageSize={pageSize} onPageChange={setWordPage} />
                        </>
                        : <div className="vocab-empty">{search.trim() ? "Không tìm thấy từ phù hợp trong chủ đề này." : "Chủ đề này chưa có từ vựng."}</div>)}
            </>}

            {tab === "saved" && (loadingSaved
                ? <div className="vocab-empty">Đang tải từ đã lưu...</div>
                : visibleSavedPage.length
                    ? <>
                        <div className="vocab-grid">{visibleSavedPage.map((item) => item.WordID && savedWordCard(item.WordID))}</div>
                        <ListPagination total={visibleSaved.length} page={currentSavedPage} pageSize={pageSize} onPageChange={setSavedPage} />
                    </>
                    : <div className="vocab-empty">{search.trim() ? "Không tìm thấy từ đã lưu phù hợp." : "Bạn chưa lưu từ vựng nào."}</div>)}

            {editingNote && <div className="vocab-note-overlay" role="presentation" onClick={() => setEditingNote(null)}>
                <section className="vocab-note-dialog" role="dialog" aria-modal="true" aria-labelledby="vocab-note-title" onClick={(event) => event.stopPropagation()}>
                    <h2 id="vocab-note-title">Ghi chú: {editingNote.WordID.Word}</h2>
                    <label htmlFor="vocab-note-input">Ghi chú cá nhân</label>
                    <textarea id="vocab-note-input" maxLength={1000} value={noteDraft} onChange={(event) => setNoteDraft(event.target.value)} />
                    <div><button type="button" className="secondary" onClick={() => setEditingNote(null)}>Hủy</button><button type="button" onClick={() => void saveNote()} disabled={savingNote}>{savingNote ? "Đang lưu..." : "Lưu ghi chú"}</button></div>
                </section>
            </div>}
        </main>
    );
}

export default VocabularyPage;
