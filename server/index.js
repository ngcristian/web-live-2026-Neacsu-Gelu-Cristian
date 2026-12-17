const express = require('express');
const cors = require('cors');
const dotenv = require('dotenv');
const morgan = require('morgan');
const { User } = require('./database/models');

const app = express();
dotenv.config();

const userRoutes = require('./routes/user.routes');

const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());
app.use(morgan('dev'));
app.use('/users', userRoutes);

app.get('/', (req, res) => {
  res.status(200).json({message: 'Hello' });
})

app.listen(PORT, () => {
  console.log(`Server started succesfully on port ${PORT}`);
})