import type { AIEvaluationResult } from "@features/user/ai-evaluation/types/ai";

interface Props {
    result: AIEvaluationResult;
}

function AIEvaluationPanel({ result }: Props) {
    const isWriting = result.kind === "writing";
    const criterionLabels: Record<string, string> = {
        "Task Response": "Đáp ứng yêu cầu đề bài",
        "Task Achievement": "Hoàn thành yêu cầu đề bài",
        "Coherence and Cohesion": "Mạch lạc và liên kết",
        "Coherence & Cohesion": "Mạch lạc và liên kết",
        "Lexical Resource": "Vốn từ vựng",
        "Grammatical Range and Accuracy": "Độ đa dạng và chính xác ngữ pháp",
        "Grammatical Range & Accuracy": "Độ đa dạng và chính xác ngữ pháp",
        "Fluency and Coherence": "Độ trôi chảy và mạch lạc",
        Pronunciation: "Phát âm",
    };
    const getCriterionLabel = (name: string) => criterionLabels[name] || name;

    return (
        <section className="ai-result" aria-label="Báo cáo đánh giá bằng AI">
            <header className="ai-report-heading">
                <div>
                    <span>ƯỚC LƯỢNG BAND ĐIỂM</span>
                    <strong>{result.estimatedOverallBand.toFixed(1)}</strong>
                </div>
                <p>Band điểm do AI ước lượng, không phải kết quả IELTS chính thức.</p>
            </header>

            <section className="ai-band-table-section">
                <h2>Bảng điểm theo tiêu chí</h2>
                <div className="ai-band-table-wrap">
                    <table className="ai-band-table">
                        <thead>
                            <tr><th>Tiêu chí</th><th>Band</th><th>Nhận xét trọng tâm</th></tr>
                        </thead>
                        <tbody>
                            {result.criteria.map((criterion) => (
                                <tr key={criterion.name}>
                                    <th>{getCriterionLabel(criterion.name)}</th>
                                    <td>{criterion.band.toFixed(1)}</td>
                                    <td>{criterion.weaknesses[0] || criterion.strengths[0] || "Chưa có nhận xét chi tiết."}</td>
                                </tr>
                            ))}
                            <tr className="ai-band-overall">
                                <th>Tổng điểm</th>
                                <td>{result.estimatedOverallBand.toFixed(1)}</td>
                                <td>Trung bình bốn tiêu chí, làm tròn theo nửa band IELTS.</td>
                            </tr>
                        </tbody>
                    </table>
                </div>
            </section>

            {result.bandRationale && (
                <div className="ai-band-rationale">
                    <h2>Vì sao bài ở band này?</h2>
                    <p>{result.bandRationale}</p>
                </div>
            )}

            {result.generalFeedback && (
                <div className="general-feedback">
                    <h2>Nhận xét tổng quan</h2>
                    <p>{result.generalFeedback}</p>
                </div>
            )}

            <section className="ai-summary-columns">
                <div>
                    <h2>Điểm mạnh</h2>
                    {result.strengths.length
                        ? <ul>{result.strengths.map((item, index) => <li key={`${item}-${index}`}>{item}</li>)}</ul>
                        : <p className="ai-muted">Chưa có điểm mạnh cụ thể được ghi nhận.</p>}
                </div>
                <div>
                    <h2>Ưu tiên cải thiện</h2>
                    {result.weaknesses.length
                        ? <ul>{result.weaknesses.map((item, index) => <li key={`${item}-${index}`}>{item}</li>)}</ul>
                        : <p className="ai-muted">Chưa ghi nhận điểm yếu cụ thể.</p>}
                </div>
            </section>

            <section className="ai-criterion-details">
                <h2>Phân tích theo tiêu chí</h2>
                <div className="ai-criterion-list">
                    {result.criteria.map((criterion) => (
                        <details className="ai-criterion-card" key={criterion.name}>
                            <summary>
                                <span>{getCriterionLabel(criterion.name)}</span>
                                <strong>{criterion.band.toFixed(1)}</strong>
                            </summary>
                            <div className="ai-criterion-content">
                                <div className="ai-criterion-columns">
                                    <div>
                                        <h4>Điểm tốt</h4>
                                        <ul>{criterion.strengths.map((item, index) => <li key={`${item}-${index}`}>{item}</li>)}</ul>
                                    </div>
                                    <div>
                                        <h4>Cần cải thiện</h4>
                                        <ul>{criterion.weaknesses.map((item, index) => <li key={`${item}-${index}`}>{item}</li>)}</ul>
                                    </div>
                                </div>
                                <div className="ai-evidence">
                                    <h4>{isWriting ? "Dẫn chứng trong bài" : "Dẫn chứng từ câu trả lời"}</h4>
                                    <ul>{criterion.evidence.map((item, index) => <li key={`${item}-${index}`}>{item}</li>)}</ul>
                                </div>
                                <div className="ai-improvements">
                                    <h4>Cách cải thiện</h4>
                                    <ul>{criterion.improvements.map((item, index) => <li key={`${item}-${index}`}>{item}</li>)}</ul>
                                </div>
                            </div>
                        </details>
                    ))}
                </div>
            </section>

            {result.priorityErrors.length > 0 && (
                <section className="ai-priority-errors">
                    <h2>{isWriting ? "Lỗi ưu tiên cần sửa" : "Ví dụ cần luyện tập"}</h2>
                    <div className="ai-error-list">
                        {result.priorityErrors.map((item, index) => (
                            <article className="ai-error-card" key={`${item.quote}-${index}`}>
                                <div className="ai-error-card-heading">
                                    <strong>{({
                                        Grammar: "Ngữ pháp",
                                        Lexical: "Từ vựng",
                                        Coherence: "Mạch lạc",
                                        Task: "Đáp ứng đề bài",
                                        "Writing issue": "Lỗi bài viết",
                                        speaking: "Luyện nói",
                                    } as Record<string, string>)[item.type] || item.type || "Cần cải thiện"}</strong>
                                    {item.location && <span>{item.location}</span>}
                                </div>
                                {item.quote && <blockquote><span>Trong bài:</span> {item.quote}</blockquote>}
                                {item.explanation && <p>{item.explanation}</p>}
                                {item.suggestion && (
                                    <p className="ai-correction"><b>Gợi ý:</b> {item.suggestion}</p>
                                )}
                            </article>
                        ))}
                    </div>
                </section>
            )}

            {isWriting && result.correctedResponse && (
                <section className="ai-corrected-response">
                    <h2>Bài viết tham khảo đã chỉnh sửa</h2>
                    <p className="ai-muted">
                        Bản chỉnh sửa giữ lại ý chính của bạn; hãy dùng để học cách diễn đạt, không học thuộc máy móc.
                    </p>
                    <div>{result.correctedResponse}</div>
                </section>
            )}

            {result.transcript && (
                <section className="transcript">
                    <h2>Bản ghi lời nói</h2>
                    <p>{result.transcript}</p>
                </section>
            )}

            {!isWriting && result.limitation && (
                <p className="ai-note"><b>Lưu ý về đánh giá:</b> {result.limitation}</p>
            )}

            {result.actionPlan.length > 0 && (
                <section className="ai-action-plan">
                    <h2>Kế hoạch luyện tập tiếp theo</h2>
                    <ol>{result.actionPlan.map((item, index) => <li key={`${item}-${index}`}>{item}</li>)}</ol>
                </section>
            )}
        </section>
    );
}

export default AIEvaluationPanel;
