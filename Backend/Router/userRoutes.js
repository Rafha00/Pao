import express from "express";

import {
    getMyProfile,
    updateMyProfile,
    getAllUsers,
    getUserById,
    updateUser,
    changeUserRole,
    deleteUser
} from "../Controller/userController.js";

import { authenticate } from "../middleware/authenticate.js";
import { authorize } from "../middleware/authorize.js";

const router = express.Router();

// Profile
router.get("/me", authenticate, getMyProfile);
router.put("/me", authenticate, updateMyProfile);

// User Management
router.get(
    "/",
    authenticate,
    authorize("admin", "manager"),
    getAllUsers
);

router.get(
    "/:id",
    authenticate,
    authorize("admin", "manager"),
    getUserById
);

router.put(
    "/:id",
    authenticate,
    authorize("admin"),
    updateUser
);

router.patch(
    "/:id/role",
    authenticate,
    authorize("admin"),
    changeUserRole
);

router.delete(
    "/:id",
    authenticate,
    authorize("admin"),
    deleteUser
);

export default router;