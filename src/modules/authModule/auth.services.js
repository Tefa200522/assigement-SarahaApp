import { compare, compareSync } from "bcryptjs";
import { create, findByEmail, findOne } from "../../DB/DBServices.js";
import { providers, userModule } from "../../DB/models/user.model.js";
import { decodeToken, tokenTypes } from "../../middleware/auth.middleware.js";
import {
  InvalidCredentialsException,
  InvalidLoginMethodException,
  InvalidOTPException,
  NotConfiermedException,
  NotFoundException,
  NotValidEmailException,
  OTPExpiredException,
} from "../../utils/exceptions.js";
import { successHandler } from "../../utils/successHandler.js";
import jwt from "jsonwebtoken";
import { createOtp, sendEmail } from "../../utils/sendEmail/sendEmail.js";
import { customAlphabet } from "nanoid";
import { template } from "../../utils/sendEmail/generateHTML.js";
import { hash } from "../../utils/bycrypt.js";
import req from "express/lib/request.js";
import res from "express/lib/response.js";

import { OAuth2Client } from "google-auth-library";
import Joi from "joi";
import {
  ReasonPhrases,
  StatusCodes,
  getReasonPhrase,
  getStatusCode,
} from "http-status-codes";
import { loginSchema } from "./auth.validation.js";

const client = new OAuth2Client();

export const signup = async (req, res, next) => {
  const { firstName, lastName, email, password, age, gendar, role, phone } =
    req.body;
  const isExist = await userModule.findOne({
    email,
    // model: userModule,filter:{
    //     email
    // }
  });
  if (isExist) {
    throw new NotValidEmailException();
  }

  const otp = createOtp();
  const subject = "email confirmation";
  const html = template(otp, firstName, subject);

  const user = await userModule.create({
    firstName,
    lastName,
    email,
    password,
    age,
    gendar,
    role,
    phone,
    emailOtp: {
      otp: hash(otp),
      expiredAt: Date.now() + 1000 * 30,
    },
  });
  await sendEmail({ to: user.email, html, subject });
  return successHandler({ res, data: user, status: 201 });
};

//10:5
//10:6
export const confirmEmail = async (req, res, next) => {
  const { otp, email } = req.body;
  const user = await findByEmail(email);
  if (!user) {
    throw new NotFoundException("email");
  }

  if (!user.emailOtp.otp) {
    throw new Error("no otp exist", { cause: 409 });
  }
  if (user.emailOtp.expiredAt <= Date.now()) {
    throw new OTPExpiredException();
  }
  if (!compare(otp, user.emailOtp.otp)) {
    throw new InvalidOTPException();
  }
  await user.updateOne({
    confirmed: true,
    $unset: {
      emailOtp: "",
    },
  });
  return successHandler({ res });
};

export const reSendEmailOtp = async (req, res, next) => {
  const { email } = req.body;
  const user = await findByEmail(email);
  if (!user) {
    throw new NotFoundException("email");
  }
  //now        10:12
  //expiredAt  10:09
  if (user.confirmed) {
    throw new Error(" alread confirmed ", { cause: 400 });
  }
  if (user.emailOtp.expiredAt > Date.now()) {
    throw new Error("use last sended otp ", { cause: 400 });
  }

  const custom = customAlphabet("0123456789");
  const otp = custom(6);
  const subject = "email confirmation (resend otp) ";
  const html = template(otp, user.firstName, subject);
  await sendEmail({ to: user.email, html, subject });
  await user.updateOne({
    emailOtp: {
      otp: hash(otp),
      expiredAt: Date.now() + 1000 * 30,
    },
  });
  return successHandler({ res });
};

export const login = async (req, res, next) => {
  const { email, password } = req.body;

  const user = await userModule.findOne({
    email,
    // model: userModule,
    // filter:{
    //     email
    // }
  });
    if (!user || !user.checkPassword(password)) {
    throw new InvalidCredentialsException();
  }
  if (!user?.confirmed) {
    throw new NotConfiermedException();
  }
  if (user.provider == providers.google) {
    throw new InvalidLoginMethodException();
  }
  // console.log(user.checkPassword(password));


  // زي نظام بصمه
  const accessToken = jwt.sign(
    {
      _id: user._id,
    },
    process.env.ACCESS_SEGNATURE,
    {
      expiresIn: "1 H",
    }
  );

  const refreshToken = jwt.sign(
    {
      _id: user._id,
    },
    process.env.REFRESH_SEGNATURE,
    {
      expiresIn: "7 D",
    }
  );

  return successHandler({
    res,
    data: {
      accessToken,
      refreshToken,
    },
    status: 200,
  });
};

export const refreshToken = async (req, res, next) => {
  const { refreshToken } = req.body;
  const user = await decodeToken({
    authorization: refreshToken,
    type: tokenTypes.refresh,
    next,
  });

  const accessToken = jwt.sign(
    {
      _id: user._id,
    },
    process.env.ACCESS_SEGNATURE,
    {
      expiresIn: "1 H",
    }
  );

  return successHandler({
    res,
    data: {
      accessToken,
    },
  });
};

export const getUserProfile = async (req, res, next) => {
  const user = req.user;

  successHandler({ res, data: user });
};

export const forgetPass = async (req, res, next) => {
  const { email } = req.body;
  const user = await findByEmail(email);
  if (!user) {
    throw new NotFoundException("email");
  }
  if (!user.confirmed) {
    throw new Error("user not confirmed", { cause: 409 });
  }
  const custom = customAlphabet("0123456789");
  const otp = custom(6);
  const subject = "forget Password ";
  const html = template(otp, user.firstName, subject);
  await sendEmail({ to: user.email, html, subject });
  await user.updateOne({
    passwordOtp: {
      otp: hash(otp),
      expiredAt: Date.now() + 1000 * 60,
    },
  });
  return successHandler({ res });
};

export const changePass = async (req, res, next) => {
  const { email, otp, password } = req.body;
  const user = await findByEmail(email);
  if (!user) {
    throw new NotFoundException("user");
  }
  if (!user.passwordOtp.otp) {
    throw new Error("no otp exist", { cause: 409 });
  }
  if (user.passwordOtp.expiredAt <= Date.now()) {
    throw new OTPExpiredException();
  }
  if (!compare(otp, user.passwordOtp.otp)) {
    throw new InvalidOTPException();
  }

  await user.updateOne({
    password,
    $unset: {
      passwordOtp: "",
    },
    changedCradentialAt: Date.now(),
  });
  return successHandler({ res });
};

export const socialLogin = async (req, res, next) => {
  const idToken = req.body.idToken;
  const ticket = await client.verifyIdToken({
    idToken,
    audience: process.env.GOOGLE_CLIENT_ID,
  });
  const {
    email,
    email_verified,
    given_name: firstName,
    family_name: lastName,
  } = ticket.getPayload();

  let user = await findByEmail(email);
  if (user?.provider == providers.system) {
    throw new InvalidLoginMethodException();
  }
  if (!user) {
    user = await userModule.create({
      email,
      firstName,
      lastName,
      confirmed: email_verified,
      provider: providers.google,
    });
  }
  if (!user.confirmed) {
    throw new NotConfiermedException();
  }

  const accessToken = jwt.sign(
    {
      _id: user._id,
    },
    process.env.ACCESS_SEGNATURE,
    {
      expiresIn: "1 H",
    }
  );

  const refreshToken = jwt.sign(
    {
      _id: user._id,
    },
    process.env.REFRESH_SEGNATURE,
    {
      expiresIn: "7 D",
    }
  );
  return successHandler({
    res,
    data: {
      accessToken,
      refreshToken,
    },
  });
};

export const updateEmail = async (req, res, next) => {
  const user = req.user;
  const { email } = req.body;
  if (user.email == email) {
    throw new Error("update your email with new email ", {
      cause: StatusCodes.BAD_REQUEST,
    });
  }
  const isExist = await findByEmail(email);
  if (isExist) {
    throw new NotValidEmailException();
  }

  const oldEmailOtp = createOtp();
  const oldEmailHTML = template(
    oldEmailOtp,
    user.firstName,
    "confirm update email"
  );
  sendEmail({
    to: user.email,
    subject: "confirm update email",
    html: oldEmailHTML,
  });
  user.oldEmailOtp = {
    otp: hash(oldEmailOtp),
    expiredAt: Date.now() + 5 * 60 * 60 * 1000,
  };

  const newEmailOtp = createOtp();
  const newEmailHTML = template(
    newEmailOtp,
    user.firstName,
    "confirm new email"
  );
  sendEmail({ to: email, subject: "confirm new email", html: newEmailHTML });
  user.newEmailOtp = {
    otp: hash(newEmailOtp),
    expiredAt: Date.now() + 5 * 60 * 60 * 1000,
  };
  user.newEmail = email;
  await user.save();

  return successHandler({ res });
};

export const confirmNewEmail = async (req, res, next) => {
  const user = req.user;

  const { oldEmailOtp, newEmailOtp } = req.body;
  if (!user.newEmailOtp?.otp) {
    console.log(0);

    throw new InvalidOTPException();
  }
  console.log(1);

  if (
    user.oldEmailOtp?.expiredAt <= Date.now() || user.newEmailOtp?.expiredAt <= Date.now()) 
  {
    throw new OTPExpiredException();
  }
  console.log(oldEmailOtp, user.oldEmailOtp.otp);
  console.log(newEmailOtp, user.newEmailOtp.otp);
  console.log(
    compare(oldEmailOtp, user.oldEmailOtp.otp),
    compare(newEmailOtp, user.newEmailOtp.otp)
  );

  if (
    !await compare(oldEmailOtp, user.oldEmailOtp.otp) || !await compare(newEmailOtp, user.newEmailOtp.otp))
  {
    throw new InvalidOTPException();
  }

  user.email = user.newEmail;
  user.newEmail = undefined;
  user.oldEmailOtp = undefined;
  user.newEmailOtp = undefined;
  await user.save();
  return successHandler({ res, data: user.email });
};
