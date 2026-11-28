import { login, logout, me, register } from "../controllers/authController.js";

// Cada clave combina método HTTP y URL con el controlador que la atiende.
export const authRoutes = {
  "POST /api/auth/register": register,
  "POST /api/auth/login": login,
  "GET /api/auth/me": me,
  "POST /api/auth/logout": logout,
};
