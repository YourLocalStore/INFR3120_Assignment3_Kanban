require('dotenv').config()

let createError = require('http-errors')
let express = require('express')
let path = require('path')
let cookieParser = require('cookie-parser')
let logger = require('morgan')

let indexRouter = require('../routes/index')
let usersRouter = require('../routes/users')
let kanbanRouter = require('../routes/kanban_routes');

let session = require("express-session")
let passport = require("passport")
let passportLocal = require("passport-local")
let mongooseFindOrCreate = require("mongoose-findorcreate")
let flash = require("connect-flash")

let GoogleStrategy = require('passport-google-oauth20').Strategy
let GitHubStrategy = require('passport-github2').Strategy

let app = express()

// Connect to the Mongoose DB, with the required URI from the ./db.js file 
const mongoose = require("mongoose")
let kanbanDB = require("./db")
mongoose.connect(kanbanDB.URI)

// Check, from the attempted connection, whether or not the user has connected 
let mongodb = mongoose.connection;
mongodb.on("error", console.error.bind(console, "Connection Error"));
mongodb.once("open", () =>{
  console.log("Connected to MongoDB")
})

// Creates an express session 
app.use(session({
  secret:"SecretKey", // Secret to be used for signing into the express session 
  saveUninitialized: false, // Should be false, since we need the user to log in first before being stored in the session
  resave: false // Typically false is used for this parameter. https://expressjs.com/en/resources/middleware/session/ 
}))

// We import the user schema into this file
let userModel = require("../models/user")

// Initiate the new Passport.js strategy for Google. 
passport.use(new GoogleStrategy({
    clientID: process.env.GOOGLE_CLIENT_ID,         // The client ID, as used in Google Cloud
    clientSecret: process.env.GOOGLE_CLIENT_SECRET, // The client secret, as used in Google Cloud
    callbackURL: "https://infr3120-assignment3-kanban.onrender.com/auth/google/callback" // This is the callback URL we supply to Google Cloud to make web requests.
  },
  function(accessToken, refreshToken, profile, cb) {

    /* 
      This function uses an extra dependency, MongooseFindOrCreate to add an extra method needed to perform this operation.
      In this case, in this user model, it attempts (or tries to create) a new entry in the document based on the googleId given.

      The update condition is supplied with the following profile values:
        - profile.id, which is the googleId
        - profile.emails, which is the Google email
        - profile.displayName, which is the Google display name

        https://www.passportjs.org/reference/normalized-profile/
    */
    userModel.findOrCreate({ 
      googleId: profile.id 
    }, 
    {
      username:    `google_user_${profile.id}`,
      email:       profile.emails[0].value,
      displayName: profile.displayName
    }, 
    function (err, user) {
      return cb(err, user);
    })
  }
))

// Initiate the new Passport.js strategy for Github. 
passport.use(new GitHubStrategy({
    clientID: process.env.GITHUB_CLIENT_ID,         // The client ID, as used in GitHub's developer tools
    clientSecret: process.env.GITHUB_CLIENT_SECRET, // The client secret, as used in GitHub's developer tools
    callbackURL: "https://infr3120-assignment3-kanban.onrender.com/auth/github/callback" // This is the callback URL we supply to GitHub on their site to make web requests.
  },

  async function(accessToken, refreshToken, profile, done) {

    /*
      Unfortunately, GitHub has a much more complicated process since they also provide the option to make your email public or private.
      However, their API allows us to be able to call for these emails. This was used in the case that when you call for an email through Passport.js, it does not
      return 'null'

      https://docs.github.com/en/enterprise-server@3.23/rest/users/emails?apiVersion=2026-03-10
    */
    try{

      // We first want to try and get a response from the API, as seen from the documentation link provided above
      const response = await fetch("https://api.github.com/user/emails", 
        {
          // Then using the headers from the documentation, we obtain authorization using whoever wants to be authenticated
          headers: {
            Accept: "application/vnd.github+json",
            Authorization: `Bearer ${accessToken}`, 
            'X-GitHub-Api-Version': '2026-03-10'
          }
        }
      )

      // Once the response from the APi succeeds, we can try to obtain the email data.
      const emailList = await response.json()
      userEmail = emailList.find(e => (e.primary && e.verified)).email // Primary Github Email

      // This condition checks if the userEmail we find is not the primary one.
      if(!userEmail){
        userEmail = emailList.find(e => (!e.primary && e.verified)).email // The verified email that Github provides, by default.
      }
    } catch(err) {
        return done(err)
    }

    /* 
      This function uses an extra dependency, MongooseFindOrCreate to add an extra method needed to perform this operation.
      In this case, in this user model, it attempts (or tries to create) a new entry in the document based on the googleId given.

      The update condition is supplied with the following profile values:
        - profile.id, which is the googleId
        - profile.displayName, which is the Google display name

        https://www.passportjs.org/reference/normalized-profile/
    */
    userModel.findOrCreate({ 
      githubId: profile.id 
    }, 
    {
      username: `github_user_${profile.id}`,
      email: userEmail,
      displayName: profile.displayName
    }, 
    function (err, user) {
      return done(err, user)
    })
  }
))

app.use(flash()) // Allow the project to apply middleware to the Flash dependency when needed 
passport.serializeUser(userModel.serializeUser())     // Determines how/what data should be stored during the session where the user has logged in. I.e., let it persist during the session
passport.deserializeUser(userModel.deserializeUser()) // Determines how to retrieve that data from the session
passport.use(userModel.createStrategy()) // Authentication method provided by PassportLocalMongoose to authenticate the model

app.use(passport.initialize()) // Initialize Passport middleware
app.use(passport.session())    // Initialize Passport session

// view engine setup
app.set('views', path.join(__dirname, '../views'))
app.set('view engine', 'ejs')

app.use(logger('dev'))
app.use(express.json())
app.use(express.urlencoded({ extended: false }));
app.use(cookieParser())
app.use(express.static(path.join(__dirname, '../public')));

app.use('/', indexRouter);
app.use('/users', usersRouter)
app.use('/', kanbanRouter)

// catch 404 and forward to error handler
app.use(function(req, res, next) {
  next(createError(404))
});

// error handler
app.use(function(err, req, res, next) {
  // set locals, only providing error in development
  res.locals.message = err.message;
  res.locals.error = req.app.get('env') === 'development' ? err : {}

  // render the error page
  res.status(err.status || 500);
  res.render('error', {
      title: "Something went wrong!",
      displayName: req.user ? req.user.displayName:""
    }
  );
});

module.exports = app
