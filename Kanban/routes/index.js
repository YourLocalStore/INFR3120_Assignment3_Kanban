let express = require('express')
let router = express.Router()

const passport = require('passport')
let DB = require('../config/db')
let User = require('../models/user')
let authFlag = false // This is a flag to see if the user authenticated properly. 

// GET operation when logging in.
router.get("/login", async(req, res, next) => {
  try{

    // If we aren't a user, then we must log in first.
    if(!req.user){

      // Render the login.ejs page
      res.render('auth/login', {
        title: "Login",
        message: req.flash("loginMessage"), // This will be some message that shows up in the login card when an error/success occurs.
        displayName: req.user ? req.user.displayName:"", // Since the user does not have a displayName, do not show it.
        authFlag: authFlag // This is to see if the user has properly authenticated. It is linked to the message variable in order to show specific messages.
      })
    } else {
        return res.redirect("/boards") // Otherwise, if we have a user that has logged in, redirect them to the boards page.
    }
  }
  catch(err){
    console.log(err)
    res.render("auth/login", {
        title: "Error!",
        error: "Error on Server"
    })
  }
})

// POST operation when logging in
router.post('/login', (req, res, next) => {

  // Passport will query the local schema from Mongoose in order to authenticate the user.
  passport.authenticate('local', (err,user,info) => {
    if(err){
      return next(err)

      // If the user is not an actual user passport has verified to exist
    } if(!user){
      authFlag = false // Set the authentication flag to false, to allow showing a specific message (below)
      req.flash('loginMessage', "Authentication Error - Try again.") // This gets passed into 'loginMessage' with the appropriate message.
      return res.redirect("/login")
    }

    // Once the user has logged in, there may be an error that occurs, so try to catch it first.
    req.login(user, (err) => {
      if(err){
        return next(err)
      }
      return res.redirect('/boards') // Otherwise, redirect to the boards page.
    })
  })(req, res, next) // This needs to be supplied in order to passport.authenticate(...) for middleware handling
})

// GET operation for registering a user
router.get("/register", async(req, res, next) =>{
  try{

    // If the user has not been authenticated, this condition is invoked
    if(!req.user){

      // Render the register.ejs file
      res.render('auth/register', {
        title: "Register an Account",
        message: req.flash("registerMessage"), // The main message that will show when something occurs, like a registration error
        displayName: req.user ? req.user.displayName:""
      })

      // Otherwise, the user is authenticated; just lead them back home
    } else {
        return res.redirect("/")
    }
  } catch(err) {
      console.log(err)
      res.render("auth/register", {
        title:"Error!",
        error: "Error occurred in the server."
    })
  }
})

// POST operation for registering a user
router.post("/register", async(req, res, next) => {
  try{

    // Create a new User object according to the user model
    let newUser = new User({
      username: req.body.username,      // Some element, holding the value "username" in the .ejs file
      password: req.body.password,      // Some element, holding the value "password" in the .ejs file
      email: req.body.email,            // Some element, holding the value "email" in the .ejs file
      displayName: req.body.displayName // Some element, holding the value "displayName" in the .ejs file
    })

    // register() is used by PassportLocalMongoose to register the user, then adds the salt/hashes to the database schema.
    await User.register(newUser, req.body.password)
    authFlag = true // In this case, the user has registered successfully
    req.flash('loginMessage', "Registration Successful!") // We should show a success message through the login screen once redirected.
    return res.redirect("/login") // Redirect to login page

  } catch(err) {
    console.log("Error inserting the new user: ", err)

    // PassportLocalMongoose built-in error which checks if the username already exists. 
    if (err.name === "UserExistsError"){
      req.flash('registerMessage', 'User already exists')

    // For another error, we should just display a generic message
    } else {
      req.flash('registerMessage', 'Registration Error')
    }
    return res.redirect('/register') // Redirect to register page
  }
})

// GET operation to log the user out 
router.get('/logout', (req, res, next) => {
  // PassportLocalmongoose logout() method to sign out
  req.logout((err) =>{
    return next(err)
  }) 
  res.redirect("/") // Redirect home once that happens, so as to not let the user stay in areas that need user authentication
})

// GET operation to authenticate using Google. First get the route needed to do so
router.get('/auth/google',

  /* 
    This will let passport authenticate based on Google, and their required "scopes"
    which are just flags to see what we must authenticate from the user.
  */
  passport.authenticate('google', {
    scope: [
      'profile', // Scope for public profile information (e.g., name)
      'email'    // Scope for Google email
    ]}
  )
)

// GET operation, in which this route gets used by Google Cloud (the handler for authentication in this case)
router.get('/auth/google/callback', 
  passport.authenticate('google', {
    failureRedirect: '/login'
  }),
  function(req, res) {
    // Successful authentication, redirect home.
    res.redirect('/boards');
  })

// // GET operation to authenticate using GitHub. First get the route needed to do so
router.get('/auth/github',
  /* 
    This will let passport authenticate based on Google, and their required "scopes"
    which are just flags to see what we must authenticate from the user.
  */
  passport.authenticate('github', {

    /* 
      The scopes vary by the service. The GitHub scopes are defined below.
      https://docs.github.com/en/apps/oauth-apps/building-oauth-apps/scopes-for-oauth-apps
    */
    scope: [ 
      'user:email', // Allow to read private email
      'read:user'   // Allow to read other user information (e.g., display name)
    ]}
  )
)

// GET operation, in which this route gets used by GitHub (the handler for authentication in this case)
router.get('/auth/github/callback', 
  passport.authenticate('github', {
    failureRedirect: '/login'
  }),
  function(req, res) {
    // Successful authentication, redirect home.
    res.redirect('/')
  }
)

/* GET home page. */
router.get('/', function(req, res, next) {
  // Render the index.ejs file
  res.render('pages/index', { 
    title: 'Kanban Board Creator', 
    displayName: req.user ? req.user.displayName : "" // If the user exists, show their display name, otherwise keep it an empty string
  })
})

/* GET about page. */
router.get('/about', function(req, res, next) {
  // Render the about.ejs file
  res.render('pages/about', {
    title: 'About', 
    displayName: req.user ? req.user.displayName : "" // If the user exists, show their display name, otherwise keep it an empty string 
  })
})

/* GET contact page. */
router.get('/contactus', function(req, res, next) {
  // Render the contact.ejs file
  res.render('pages/contact', { 
    title: 'Contact Us', 
    displayName: req.user ? req.user.displayName : "" // If the user exists, show their display name, otherwise keep it an empty string
  })
})

module.exports = router;
