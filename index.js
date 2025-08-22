import express from "express";
import mongoose from "mongoose";
import path from "path";
import { fileURLToPath } from "url";
import Listing from "./models/listing.js";
import methodOverride from 'method-override';
import ejsMate from "ejs-mate";
import wrapAsync from "./utils/wrapAsync.js";
import ExpressError from "./utils/ExpressError.js";
import listingSchema from "./schema.js";
import { resourceLimits } from "worker_threads";
import bcrypt from "bcryptjs";
import jwt from 'jsonwebtoken';
import cors from 'cors';
import helmet from "helmet";

const app = express();
const port = 2000;
// for put method use
app.use(methodOverride("_method"));

//use ejs-locals for ejs templates
app.engine('ejs',ejsMate);

// for post request to get value in req.body
app.use(express.urlencoded({ extended: true }));

// Fix for __dirname in ES Modules
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

// Set EJS as the view engine
app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));

// to access public folder like css and js files
app.use(express.static(path.join(__dirname,"/public")));

// MongoDB connection
const MONGO_URL = "mongodb://127.0.0.1:27017/wanderlust";

async function main() {
  await mongoose.connect(MONGO_URL);
  console.log("Connected to DB main");
}

main().catch((err) => console.log(err));

// Routes
app.get("/", (req, res) => {
  res.render('listings/home');
});

const validateListing=(req,res,next)=>{
  let {error}= listingSchema.validate(req.body);
  if(error){
    let erMsg= error.details.map((el)=>el.message).join(",");
    throw new ExpressError(400,erMsg  );
  }
}

app.get("/listings", wrapAsync(async (req, res) => {
  const allListings = await Listing.find({});
  res.render("listings/index", { allListings });
})
);
//newListings
app.get('/listings/new',wrapAsync(async (req,res)=>{
  res.render("listings/new.ejs");
})
);

//post request from new.ejs to add form 
app.post('/listings',
  validateListing,
  wrapAsync(async (req,res,next)=>{
  console.log(req.body.listing);
  const newListing= new Listing(req.body.listing);
  await newListing.save();
  res.redirect('/listings');  
})
);

// edit the listing
app.get('/listings/:id/edit',wrapAsync(async (req,res)=>{
  const {id}= req.params;
  let listingDetails=await Listing.findById(id);
    res.render('listings/edit.ejs',{listingDetails});
})
);
//put request from edit.ejs
app.put('/listings/:id',
  validateListing,
  wrapAsync(async(req,res)=>{
  let {id}= req.params;
  let allListings=req.body.listing;
  await Listing.findByIdAndUpdate(id,allListings);
  res.redirect("/listings");
})
);
// delete get request from show route
app.delete('/listings/:id',wrapAsync(async(req,res)=>{
  let {id}= req.params;
  let deleteListing= await Listing.findByIdAndDelete(id);
  console.log(deleteListing);
  res.redirect('/listings');
})
);

app.get('/listings/signup', (req, res) => {
  res.render("listings/signup");
});
//show.ejs
app.get('/listings/:id',wrapAsync(async (req,res)=>{
  let {id}= req.params;
  let listingDetails=await Listing.findById(id);
  res.render('listings/show.ejs',{listingDetails});
})
);
app.all("*",(req,res,next)=>{
  next(new ExpressError(404,"Page Not Found!"));
})

// Server Side Custom Error Handling validation
app.use((err, req, res, next) => {
  const { statusCode = 500, message = "Something went wrong" } = err;
  res.render('listings/error.ejs',{message});
  // res.status(statusCode).send(message);
});
                 
// Start Server
app.listen(port, () => {
  console.log(`Server is running on port ${port}`);
});
