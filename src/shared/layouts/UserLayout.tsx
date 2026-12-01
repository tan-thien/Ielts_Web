import { Outlet } from "react-router-dom";
import Header from "../components/common/Header";
import Footer from "../components/common/Footer";
import "./UserLayout.css";

function UserLayout() {

    return (
        <>
            <Header />
            <main className="page-wrapper">
                <Outlet />
            </main>
            <Footer />
        </>
    );

}

export default UserLayout;