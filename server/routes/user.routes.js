const { User } = require('../database/models');
const express = require('express');
const bcrypt = require('bcrypt');

const router = express.Router();

router.post('/', async (req, res) => {
    try {
        const existingUser = await User.findOne({ 
            where: { 
                email: req.body.email 
            } 
        })

        if(existingUser){
            return res.status(400).json({success: false, message: 'User already exists', data: {}});
        }

        const salt = bcrypt.genSaltSync(10);
        const hashedPassword = bcrypt.hashSync(req.body.password, salt);

        const user = await User.create({
            ...req.body,
            password: hashedPassword,
        })

        delete user.dataValues.password;

        res.status(201).json({success: true, message: 'User created successfully', data: user});

    } catch (error) {
        res.status(500).json({succsess: false, message: 'Error creating user', error: error.message});
    }
})

module.exports = router;