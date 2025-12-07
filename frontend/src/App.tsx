import { BrowserRouter, Routes, Route } from "react-router-dom";
import Layout from "./components/Layout";

import Home from "./pages/Home";
import Trips from "./pages/Trips";
import Friends from "./pages/Friends";
import Reviews from "./pages/Reviews";
import Profile from "./pages/Profile";
import Login from "./pages/Login";
import Register from "./pages/Register";
import Recommendations from "./pages/Recommendations";

import SharedVisits from "./pages/SharedVisits";
import FriendRecommendations from "./pages/FriendRecommendations";

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* All pages share the Layout */}
        <Route element={<Layout />}>
          <Route path="/" element={<Home />} />
          <Route path="/trips" element={<Trips />} />
          <Route path="/friends" element={<Friends />} />
          <Route path="/reviews" element={<Reviews />} />
          <Route path="/profile" element={<Profile />} />
          <Route path="/recommendations" element={<Recommendations />} />


          <Route path="/shared/:friendId" element={<SharedVisits />} />
          <Route
            path="/friend-recommendations/:friendId"
            element={<FriendRecommendations />}
          />

          {/* Login + Register also use Layout, so navbar appears */}
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}
