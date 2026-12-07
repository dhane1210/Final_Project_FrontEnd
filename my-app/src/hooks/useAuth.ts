import axios from "axios";

const API_URL = "http://localhost:8080/api/auth";

const api = axios.create({
  baseURL: API_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

export const login = async (email: string, password: string) => {
  const res = await api.post("/login", { email, password });
  const { token, user } = res.data;

  if (token) {
    localStorage.setItem("token", token);
    localStorage.setItem("user", JSON.stringify(user));
  }

  return res.data;
};

export const register = async (username: string, email: string, password: string, role: string) => {
  return await api.post("/register", {
    username,
    email,
    password,
    role,
  });
};

export const getToken = () => localStorage.getItem("token");

export const getUser = () => {
  const data = localStorage.getItem("user");
  return data ? JSON.parse(data) : null;
};

export const logout = () => {
  localStorage.removeItem("token");
  localStorage.removeItem("user");
  window.location.href = "/auth"; 
};
