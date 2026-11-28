import { saveWin } from "../controllers/profileController.js";

export const profileRoutes = {
  "POST /api/profile/wins": saveWin,
};
