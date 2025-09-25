import { Router } from "express";
import * as messageServices from "./message.services.js";
import { auth } from "../../middleware/auth.middleware.js";
const router = Router ({
    mergeParams: true
})


router.post('/send-message{/:from}',messageServices.sendMessage)
router.get('/get-all-messages',auth(),messageServices.getAllMessages)
router.get('/get-message/:id',auth(),messageServices.getSingleMessage)
router.delete('/delete-message/:id',auth(),messageServices.deleteMessage)
router.get('/',messageServices.getUserMessages)
export default router;