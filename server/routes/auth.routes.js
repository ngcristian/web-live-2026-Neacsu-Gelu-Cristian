const express = require('express');
const bcrypt = require('bcrypt');
const jwt = require('jsonwebtoken');
const { User } = require('../database/models');

const router = express.Router();

router.post('/login', async (req, res) => {
    const { email, password } = req.body;

    const existingUser = await User.findOne({
         where: { 
            email: email,
        } 
    });
    if(!existingUser){
        return res.status(400).json({success: false, message: 'User does not found', data: {}});
    }

    const isPasswordValid = bcrypt.compareSync(password, existingUser.DataValues.password);

    if(!isPasswordValid){
        return res.status(400).json({success: false, message: 'Not the same password', data: {}});
    }

    const token = jwt.sign({id: existingUser.DataValues.id, role: existingUser.DataValues.role}, process.env.JWT_SECRET);

})


module.exports = router;