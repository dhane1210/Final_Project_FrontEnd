import { useState, useEffect } from "react";
import axios from "axios";
import { getToken } from "./useAuth";

export interface Community { id: number; name: string; }
export interface Appointment { id: number; date: string; title: string; doctor: string; }
export interface BlogPost { id: number; title: string; createdAt: string; }
export interface Meeting { id: number; communityId: number; date: string; topic: string; }

export const useUserDashboard = () => {
  const [loading, setLoading] = useState(true);
  const [communities, setCommunities] = useState<Community[]>([]);
  const [appointments, setAppointments] = useState<Appointment[]>([]);
  const [blogs, setBlogs] = useState<BlogPost[]>([]);
  const [meetings, setMeetings] = useState<Meeting[]>([]);
  const [userName, setUserName] = useState<string>("");

  useEffect(() => {
    const load = async () => {
      try {
        const token = getToken();
        if (!token) return;

        const auth = { headers: { Authorization: `Bearer ${token}` } };

        // 1️⃣ Get logged-in user info
        const userRes = await axios.get("http://localhost:8080/api/users/me", auth);
        const user = userRes.data;

        setUserName(user.username);

        // 2️⃣ Get communities the user has joined
        const commRes = await axios.get("http://localhost:8080/api/communities/joined", auth);
        const joinedCommunities = commRes.data;
        setCommunities(joinedCommunities);

        // 3️⃣ Collect community IDs to fetch meetings
        const communityIds = joinedCommunities.map((c: Community) => c.id);
        const meetingResults: Meeting[] = [];

        for (const id of communityIds) {
          const res = await axios.get<Meeting[]>(
            `http://localhost:8080/api/meetings/community/${id}`,
            auth
          );
          meetingResults.push(...res.data);
        }
        setMeetings(meetingResults);

        // 4️⃣ Appointments & Blogs are not yet implemented — simulate for now
        setAppointments([
          { id: 1, title: "Appointment with Dr. Lee", doctor: "Dr. Lee", date: "2025-07-15" }
        ]);
        setBlogs([
          { id: 1, title: "My Mental Health Journey", createdAt: "2025-07-12" }
        ]);
      } catch (e) {
        console.error("Dashboard fetch error", e);
      } finally {
        setLoading(false);
      }
    };

    load();
  }, []);

  return { loading, communities, appointments, blogs, meetings, userName };
};
