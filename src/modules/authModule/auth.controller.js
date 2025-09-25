import { Router } from "express";
import * as authServices from "./auth.services.js";
import { errorHandle } from "../../utils/errorHandling.js";
import { auth } from "../../middleware/auth.middleware.js";
import res from "express/lib/response.js";
import req from "express/lib/request.js";
import Joi from "joi";
import { StatusCodes } from "http-status-codes";
import { loginSchema, signupSchema } from "./auth.validation.js";
import { validation } from "../../middleware/validation.middleware.js";

const router = Router ()

router.post('/signup', validation(signupSchema), errorHandle(authServices.signup))//
router.post('/confirm-email', authServices.confirmEmail)//
router.post('/resend-email-otp', authServices.reSendEmailOtp)//

router.post('/login',validation(loginSchema) ,authServices.login)

router.get('/', auth(),authServices.getUserProfile)

router.post('/refresh-token',authServices.refreshToken)

router.post ('/forget-Password',authServices.forgetPass)
router.post ('/change-Password',authServices.changePass)

router.post ('/social-login', authServices.socialLogin)


router.patch('/update-email',auth(),authServices.updateEmail)
router.patch('/confirm-new-email',auth(),authServices.confirmNewEmail)

export default router