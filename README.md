Second-Year Web & Script Programming Assignment for IT

# Welcome to the Kanban Board Creator!

This web application is designed so that you can create your own Kanban board!

As a quick note, this portfolio is also being deployed on [Render](https://infr3120-assignment3-kanban.onrender.com). 

![Image](https://github.com/YourLocalStore/INFR3120_Assignment3_Kanban/blob/main/kb_landingpage.png)

###### * The current Bootstrap version being used in this project is Version 5.3., which may differ in terms of documentation and syntax across all other versions.

# Media Queries / Custom CSS
Media queries and my own CSS was used in order to add additional styling to specific elements that could not be otherwise be done traditionally in Bootstrap. 
Documented below are the said CSS styles I have applied.

## index_style.css
```css
/* These contain linear gradients for the background of specific pages. */

.pageContainer, html{

  /* In short, define a 60-degree linear gradient, using opacities of 0.5 (50%) */
  background: linear-gradient(60deg, 
  rgba(62, 197, 255, 0.5) 33%, 
  rgba(173, 196, 117, 0.5) 66%,
   rgba(255, 81, 814, 0.5) 99%
  ), 

  /* Then to darken it, we can overlay another gradient, all black, which is more visible with 0.9 (90%) opacity */
  linear-gradient(
    rgba(0, 0, 0, 0.9) 33%,
    rgba(0, 0, 0, 0.9) 66%,
    rgba(0, 0, 0, 0.9) 99%
  )
}

#bootstrap-overrides{

  /* The same process happens above, except the colors are darkened further. */
  background: linear-gradient(60deg, 
  rgba(62, 197, 255, 0.2) 33%, 
  rgba(173, 196, 117, 0.2) 66%,
   rgba(255, 81, 814, 0.2) 99%
  ), 
  linear-gradient(
    rgba(0, 0, 0, 0.9) 33%,
    rgba(0, 0, 0, 0.9) 66%,
    rgba(0, 0, 0, 0.9) 99%
  ),

  /* An image is also used under these gradients. */
  url('/images/register.png'); 
  background-position: center; 
  background-size: cover;
}
```

## media.css 
```css
/* 
    Media queries are used here to only hide/show specific content from each view, or fix any possible issues
    that each breakpoint might have when displaying certain content.

    Each breakpoint that Bootstrap uses is described here:
        https://getbootstrap.com/docs/5.2/layout/breakpoints/
*/

/* FOR THE 'XS' BREAKPOINT */
@media only screen and (max-width:575px) {
    /* This makes the main (larger) navigation bar disappear, in place of a smaller, collapsible one (mdBreakpointNav) */
    .mainNav li, ul.socialsNav{
        display:none
    }

    .mdBreakpointNav{
        margin-left: -20px !important
    }

}

/* FOR THE 'SM' BREAKPOINT */
@media only screen and (min-width:576px) and (max-width:767px) {
    .mainNav li, ul.socialsNav{
        display:none
    }
    .mdBreakpointNav{
        margin-left: -20px !important
    }
}

/* FOR THE 'MD' BREAKPOINT */
@media only screen and (min-width:768px) and (max-width:991px) {
    .mainNav li, ul.socialsNav{
        display:none
    }
    .mdBreakpointNav{
        margin-left: -20px !important
    }

}

/* FOR THE 'LG' BREAKPOINT */
@media only screen and (min-width:992px){
    .mdBreakpointNav .navbar-nav .nav-item button{
        display: none
    }
}
```

## style.css
```css
body {
  font-family: "Inter";
  font-size:14px;
  zoom: 1.1; /* By default, keep the zoom at 1.1x relative to the browser's default zoom */
  margin-bottom: 250px; /* This is particularly because adding many cards in a column would cause the fixed-bottom footer to cover them. 250px is an approximate height for the footer. */
}

a {
  color: #00B7FF;
}

/* These are custom buttons to override Bootstrap's main color schemes for buttons (e.g., btn-primary, btn-dark, btn-warning, etc..) */
.btn.blueBtn.btn-custom{
  --bs-btn-color: white;
  --bs-btn-bg: #3ec5ff
}

.btn.greenBtn.btn-custom{
  --bs-btn-color: white;
  --bs-btn-bg: #adc475
}

.btn.redBtn.btn-custom{
  --bs-btn-color: white;
  --bs-btn-bg: #ff5151
}

.btn.googleBtn.btn-custom{
  --bs-btn-bg: white
}

/* This section is reserved for the header and footer sections of the page. */
.navbar-brand img{
  width:3rem;
}

.row .copyright a{
  pointer-events: none;
  color: white;
}

.social-col a{
  color: #FFFFFF8C;  /* This is the default color used by the bootstrap navbar-dark for text. */
  transition: 0.15s ease;
}

#bootstrap-overrides .social-col a:hover{
  color:white;
}

#bootstrap-overrides .category-link, .test-col-link{
  color: #FFFFFF8C;
  transition: 0.15s ease;
}

#bootstrap-overrides .category-link:hover, .social-col:hover{
  color:white
}

#bootstrap-overrides footer div .row a{
  text-decoration: none;
}
```

