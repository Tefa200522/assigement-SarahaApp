import { Router } from "express";
import { covarImages, deleteUser, getProfile, getUserById, profileImage, restoreAccount, shareProfile, softDelete, updateBasicInfo } from "./user.services.js";
import { validation } from "../../middleware/validation.middleware.js";
import { getUserByIdSchema, profileImageSchema, updateBasicInfoSchema } from "./user.validation.js";
import { allowTo, auth } from "../../middleware/auth.middleware.js";
import { Roles } from "../../DB/models/user.model.js";
import { uploadToCloud } from "../../utils/multer/multer.cloud.js";
import messageRouter from "../messageModule/message.controller.js"
const router = Router ()

router.use('/get-user/:id/messages',messageRouter)


router.get('/share-profile', auth(), shareProfile)

router.patch('/soft-delete/:id',auth(),allowTo(Roles.admin),softDelete)
router.patch('/restore-account/:id',auth(),allowTo(Roles.admin),restoreAccount)
router.delete('/hard-delete', auth(), deleteUser)

router.get('/{:id}',validation(getUserByIdSchema),getProfile)

router.patch('/update-basic-info',validation(updateBasicInfoSchema),auth(),updateBasicInfo)

router.patch(
    '/profile-image',
    auth(),
    uploadToCloud().single('profileImage'),
    validation(profileImageSchema),
    profileImage
)


router.patch(
    '/cover-images',
    auth(),
    uploadToCloud().array('coverImages',5),
    covarImages
)



router.get('/get-user/:id',getUserById)
export default router;