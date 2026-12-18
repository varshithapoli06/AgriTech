import bcrypt from "bcryptjs";
import { User } from "../models.js";
import { fail, tokenFor } from "../auth.js";

const pick=(body,keys)=>Object.fromEntries(keys.filter(k=>Object.hasOwn(body,k)).map(k=>[k,body[k]]));
const publicUser=u=>({id:u._id,name:u.name,email:u.email,role:u.role,phone:u.phone,location:u.location,farmName:u.farmName,bio:u.bio});
const emailOK=e=>typeof e==='string'&&/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)&&e.length<=200;

export const register = async (req, res) => {
  const { name, email, password, role, location } = req.body;

  if (
    typeof name !== "string" ||
    typeof email !== "string" ||
    typeof password !== "string" ||
    !name.trim() ||
    !email.trim() ||
    !password
  ) {
    throw fail(400, "All required fields must be filled.");
  }

  const normalizedEmail = email.trim().toLowerCase();

  if (!emailOK(normalizedEmail)) {
    throw fail(400, "Enter a valid email address.");
  }

  if (
    password.length < 8 ||
    Buffer.byteLength(password, "utf8") > 72
  ) {
    throw fail(400, "Password must be 8–72 bytes long.");
  }

  const allowedRoles = [
    "farmer",
    "customer",
    "landowner",
    "business"
  ];

  if (!allowedRoles.includes(role)) {
    throw fail(400, "Please select a valid role.");
  }

  const existingUser = await User.findOne({
    email: normalizedEmail
  });

  if (existingUser) {
    throw fail(409, "This email is already registered.");
  }

  const hashedPassword = await bcrypt.hash(password, 12);

  const user = await User.create({
    name: name.trim(),
    email: normalizedEmail,
    password: hashedPassword,
    role,
    location: typeof location === "string"
      ? location.trim()
      : "",
    active: true
  });

  res.status(201).json({
    token: tokenFor(user),
    user: publicUser(user)
  });
};

export const login = async (req, res) => {
  const { email, password, role } = req.body;

  if (
    typeof email !== "string" ||
    typeof password !== "string" ||
    !email.trim() ||
    !password ||
    !role
  ) {
    throw fail(400, "Enter email, password and select a role.");
  }

  const normalizedEmail = email.trim().toLowerCase();

  if (
    !emailOK(normalizedEmail) ||
    Buffer.byteLength(password, "utf8") > 72
  ) {
    throw fail(400, "Invalid login details.");
  }

  const allowedRoles = [
    "farmer",
    "customer",
    "admin",
    "landowner",
    "business"
  ];

  if (!allowedRoles.includes(role)) {
    throw fail(400, "Invalid login role.");
  }

  // Search for an existing account with the selected role.
  const user = await User.findOne({
    email: normalizedEmail,
    role: role,
    active: true
  }).select("+password");

  if (!user) {
    throw fail(401, "Invalid email, password or selected role.");
  }

  const validPassword = await bcrypt.compare(
    password,
    user.password
  );

  if (!validPassword) {
    throw fail(401, "Invalid email, password or selected role.");
  }

  res.status(200).json({
    token: tokenFor(user),
    user: publicUser(user)
  });
};

export const getProfile = async (req, res) => {
  res.json(publicUser(req.user));
};

export const updateProfile = async (req, res) => {
  Object.assign(
    req.user,
    pick(req.body, ["name", "phone", "location", "farmName", "bio"])
  );
  await req.user.save();
  res.json(publicUser(req.user));
};
