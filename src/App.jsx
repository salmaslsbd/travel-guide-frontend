// src/App.jsx
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import PlanTrip from './pages/PlanTrip';
import TripDetail from './pages/TripDetail';
import TripHistory from './pages/TripHistory';
import PlaceDetail from './pages/PlaceDetail';
import Navbar from './components/Navbar';
import SoloAudioPlayer from './components/SoloAudioPlayer';

export default function App() {
  return (
    <BrowserRouter>
      <Navbar />
      <Routes>
        <Route path="/" element={<PlanTrip />} />
        <Route path="/trip/:id" element={<TripDetail />} />
        <Route path="/place/:id" element={<PlaceDetail />} />
        <Route path="/history" element={<TripHistory />} />
        <Route path="*" element={<Navigate to="/" />} />
      </Routes>
      <SoloAudioPlayer />
    </BrowserRouter>
  );
}