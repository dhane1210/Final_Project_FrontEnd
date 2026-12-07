import { useEffect, useState } from "react";
import axios from "axios";
import { getUser, getToken } from "./useAuth";
import type { DoctorProfile, Community } from "./types";

export const useDoctorProfile = () => {
  const [profile, setProfile] = useState<DoctorProfile | null>(null);
  const [communities, setCommunities] = useState<Community[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchDoctorData = async () => {
      try {
        const user = getUser();
        const token = getToken();

        if (!user || user.role !== "DOCTOR") return;

        // Fetch doctor profile
        const profileRes = await axios.get<DoctorProfile>(
          `http://localhost:8080/api/doctors/${user.id}`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );
        setProfile(profileRes.data);

        // Fetch communities created by this doctor (from /mine)
        const communityRes = await axios.get<Community[]>(
          `http://localhost:8080/api/communities/mine`,
          {
            headers: {
              Authorization: `Bearer ${token}`,
            },
          }
        );
        setCommunities(communityRes.data);

      } catch (err) {
        console.error("Doctor profile fetch error", err);
      } finally {
        setLoading(false);
      }
    };

    fetchDoctorData();
  }, []);

  return { profile, communities, loading };
};
