import { Routes, Route } from "react-router-dom";
import Home from "../pages/Home";
import Auth from "../pages/Auth";
import Profile from "../pages/Profile";
import Community from "../pages/Community";
import Footer from "../src/components/layout/Footer";
import DoctorProfilePage from "./components/doctor/DoctorProfilePage";
import UserDashboard from "../pages/UserDashboard";

function App() {
  return (
    <>
      <Routes>
        <Route path="/" element={<Home />} />
        <Route path="/auth" element={<Auth />} />
        <Route path="/community" element={<Community />} />
        <Route path="/profile" element={<Profile />} />
        <Route path="/doctor" element={<DoctorProfilePage />} />
        <Route path="/userdashboard" element={<UserDashboard />} />
      </Routes>
      <Footer />
    </>
  );
}

export default App;
