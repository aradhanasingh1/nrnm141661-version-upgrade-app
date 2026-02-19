import * as express from 'express';
import { Request, Response } from 'express';
import bcrypt from 'bcryptjs';
import { connect } from '../services/mongodb';
import { sign } from '../services/jwt';

const router = express.Router();

router.post('/register', async (req: Request, res: Response) => {
  // Destructuring matching the frontend: JSON.stringify({ email, password, role })
  const { email, password, role } = req.body;

  // Validation
  if (!email || !password) {
    return res.status(400).json({ message: 'Missing credentials' });
  }

  try {
    const db = await connect();

    // 1. Check if user already exists to prevent duplicates
    const existingUser = await db.collection('user').findOne({ email });
    if (existingUser) {
      return res.status(400).json({ message: 'User already exists with this email' });
    }

    // 2. Hash the password (using bcrypt as per your package.json)
    const saltRounds = 10;
    const hashedPassword = bcrypt.hashSync(password, saltRounds);

    // 3. Insert into the 'user' collection
    // We explicitly store the role, defaulting to 'user' if not provided by frontend
    await db.collection('user').insertOne({
      email,
      password: hashedPassword,
      role: role || 'user',
      createdAt: new Date()
    });

    // 4. Return success response
    // Frontend checks if (response.ok), so status 200/201 is perfect
    return res.status(201).json({ success: true });

  } catch (err) {
    console.error('Registration Error:', err);
    return res.status(500).json({ message: 'Registration failed due to server error' });
  }
});

router.post('/login', async (req: Request, res: Response) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ message: 'Email and password are required' });
  }

  try {
    const db = await connect();
    // Ensuring we look in the 'user' collection to match your Register API
    const user = await db.collection('user').findOne({ email });

    // 1. Validate User existence and Password
    if (!user || !bcrypt.compareSync(password, user.password)) {
      // 401 Unauthorized matches your frontend's 'else' block for error handling
      return res.status(401).json({ message: 'Invalid email or password' });
    }

    // 2. Generate JWT Token
    // We include the role in the payload so middleware can check it later
    const token = sign({ 
      id: user._id, 
      email: user.email, 
      role: user.role || 'user' 
    });

    // 3. Set Cookie
    // httpOnly: true prevents XSS attacks from reading the token
    res.cookie('token', token, { 
      httpOnly: true, 
      maxAge: 86400000, // 24 hours
      path: '/' // Ensure cookie is available across the whole site
    });

    // 4. Send Success Response
    // res.json() defaults to status 200, which your frontend requires
    return res.status(200).json({ 
      success: true, 
      role: user.role || 'user' // Returning role for the frontend Router.push logic
    });

  } catch (err) {
    console.error('Login Error:', err);
    return res.status(500).json({ message: 'Internal server error' });
  }
});

router.post('/logout', (req: Request, res: Response) => {
  // clearCookie tells the browser to delete the cookie named 'token'
  // It is important to match the path used when the cookie was created
  res.clearCookie('token', { path: '/' });
  
  return res.status(200).json({ success: true, message: 'Logged out successfully' });
});

export default router;