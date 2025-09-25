import { compareSync, hashSync } from "bcryptjs";
import { text } from "express";

export const hash = (password) => {
    return hashSync(password, Number(process.env.BCRTPT_SALT_ROUNDS));
}



export const compare = (text, hashedText) => {
    return compareSync(text, hashedText)
}
