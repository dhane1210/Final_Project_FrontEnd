// src/hooks/types.ts

export interface User {
    id: number;
    username: string;
    email: string;
    role?: string; // Optional if not always present
  }
  
  export interface DoctorProfile {
    id: number;
    licenseNo: string;
    specialty: string;
    xpPoints: number;
    badgeTier: string;
    user: User;
  }
  
  export interface Community {
    id: number;
    name: string;
    patients: number;
    meetings: number;
  }
  