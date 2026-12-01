import { useState } from "react";
import { FaGlobe, FaLanguage, FaSun } from "react-icons/fa";
// import { FaMoon } from "react-icons/fa";
import { useLanguage } from "../../../i18n/useLanguage";
import type { AppLanguage } from "../../../i18n/translations";
// import { useTheme } from "@shared/theme/useTheme";
import "./SettingsPage.css";

function SettingsPage({ isAdmin = false }: { isAdmin?: boolean }) {
    const { language, setLanguage } = useLanguage();
    // const { theme, setTheme } = useTheme();
    const [saved, setSaved] = useState(false);

    const handleLanguageChange = (nextLanguage: AppLanguage) => {
        setLanguage(nextLanguage);
        setSaved(true);
    };

    return (
        <main className="settings-page">
            <header className="settings-page-header">
                <span className="settings-page-eyebrow">
                    {isAdmin ? "ADMIN SETTINGS" : "ACCOUNT SETTINGS"}
                </span>
                <h1>{isAdmin ? "Cài đặt quản trị" : "Cài đặt"}</h1>
                <p>Tùy chỉnh trải nghiệm sử dụng website.</p>
            </header>

            <section className="settings-card">
                <div className="settings-card-heading">
                    <span className="settings-language-icon"><FaGlobe /></span>
                    <div>
                        <h2>Cài đặt ngôn ngữ</h2>
                        <p>Chọn ngôn ngữ muốn sử dụng trên website.</p>
                    </div>
                </div>
                <label className="settings-language-label" htmlFor="settings-language">
                    Ngôn ngữ hiển thị
                </label>
                <div className="settings-language-select-wrap">
                    <FaLanguage aria-hidden="true" />
                    <select
                        id="settings-language"
                        value={language}
                        onChange={(event) => handleLanguageChange(event.target.value as AppLanguage)}
                    >
                        <option value="vi">Tiếng Việt</option>
                        <option value="en">English</option>
                    </select>
                </div>
                <p className="settings-language-help">
                    Tùy chọn ngôn ngữ được lưu trên thiết bị này.
                </p>
                {saved && <p className="settings-saved" role="status">Ngôn ngữ đã được cập nhật.</p>}
            </section>

            <section className="settings-card">
                <div className="settings-card-heading">
                    <span className="settings-theme-icon"><FaSun /></span>
                    <div>
                        <h2>Giao diện</h2>
                        <p>Tùy chỉnh giao diện hiển thị của IELTS Web.</p>
                    </div>
                </div>
                <div className="settings-theme-options" role="group" aria-label="Chọn giao diện">
                    {/* <button
                        type="button"
                        className={theme === "light" ? "active" : ""}
                        aria-pressed={theme === "light"}
                        onClick={() => setTheme("light")}
                    >
                        <FaSun aria-hidden="true" />
                        <span><strong>Light Mode</strong><small>Giao diện sáng</small></span>
                    </button>
                    <button
                        type="button"
                        className={theme === "dark" ? "active" : ""}
                        aria-pressed={theme === "dark"}
                        onClick={() => setTheme("dark")}
                    >
                        <FaMoon aria-hidden="true" />
                        <span><strong>Dark Mode</strong><small>Giao diện tối</small></span>
                    </button> */}
                </div>
                <p className="settings-language-help">Lựa chọn này đang được phát triển.</p>
            </section>
        </main>
    );
}

export default SettingsPage;
