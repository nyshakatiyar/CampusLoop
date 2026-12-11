import mongoose from 'mongoose';

const userSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 80,
    },
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    passwordHash: {
      type: String,
      required: true,
      select: false,
    },
    campus: {
      type: String,
      required: true,
      trim: true,
      minlength: 2,
      maxlength: 120,
    },
  },
  { timestamps: true },
);

const User = mongoose.model('User', userSchema);

export default User;
