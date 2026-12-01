import ReactDOM from "react-dom/client";
import App from "./App";
import "bootstrap/dist/css/bootstrap.min.css";
import "antd/dist/reset.css";
import "../shared/styles/theme.css";
import { BrowserRouter } from "react-router-dom";
import { LanguageProvider } from "../i18n/LanguageProvider";
import { ThemeProvider } from "@shared/theme/ThemeProvider";

ReactDOM.createRoot(document.getElementById("root")!).render(

    <ThemeProvider>
        <BrowserRouter>
            <LanguageProvider>
                <App />
            </LanguageProvider>
        </BrowserRouter>
    </ThemeProvider>

);