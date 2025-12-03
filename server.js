/********************************************************************************
*  WEB322 – Assignment 03
*
*  I declare that this assignment is my own work in accordance with Seneca's
*  Academic Integrity Policy:
*
*  https://www.senecapolytechnic.ca/about/policies/academic-integrity-policy.html
*
*  Name: Soyun Kim
*  Student ID: 174021238
*  Date: 12/02/2025
*
*  Published URL:  https://webassgin3.vercel.app/
********************************************************************************/

require('dotenv').config();
const express = require("express");
const path = require("path");
const clientSessions = require("client-sessions");
const projectsModule = require("./modules/projects");

const app = express();
const PORT = process.env.PORT || 8080;

// Middleware
app.use(express.urlencoded({ extended: true }));
app.set("view engine", "ejs");
app.set("views", path.join(__dirname, "views"));
app.use(express.static(path.join(__dirname, "public")));

// Client Sessions
app.use(clientSessions({
  cookieName: "session",
  secret: process.env.SESSIONSECRET,
  duration: 24 * 60 * 60 * 1000, // 24 hours
  activeDuration: 1000 * 60 * 5 // 5 minutes
}));


app.use((req, res, next) => {
  res.locals.session = req.session;
  next();
});


const sectors = [
  { id: 1, sector_name: "Land Sinks" },
  { id: 2, sector_name: "Industry" },
  { id: 3, sector_name: "Transportation" },
  { id: 4, sector_name: "Electricity" },
  { id: 5, sector_name: "Food, Agriculture, and Land Use" }
];

app.use((req, res, next) => {
  res.locals.sectors = sectors;
  res.locals.activeSector = req.query.sector || "";
  next();
});


function ensureLogin(req, res, next) {
  if (!req.session.user) {
    res.redirect('/login');
  } else {
    next();
  }
}

// HOME
app.get("/", (req, res) => {
  projectsModule.getAllProjects()
    .then(projects => {
      const featured = projects.slice(0, 3);
      res.render("home", { featured });
    })
    .catch(err => {
      res.render("500", { message: `Error: ${err}` });
    });
});

// ABOUT
app.get("/about", (req, res) => {
  res.render("about");
});

// LOGIN - GET
app.get("/login", (req, res) => {
  res.render("login", { errorMessage: "", userName: "" });
});

// LOGIN - POST
app.post("/login", (req, res) => {
  const { userName, password } = req.body;
  
  if (userName === process.env.ADMINUSER && password === process.env.ADMINPASSWORD) {
    req.session.user = {
      userName: process.env.ADMINUSER
    };
    res.redirect('/solutions/projects');
  } else {
    res.render("login", {
      errorMessage: 'Invalid User Name or Password',
      userName: userName
    });
  }
});

// LOGOUT
app.get("/logout", (req, res) => {
  req.session.reset();
  res.redirect('/');
});

// ALL PROJECTS
app.get("/solutions/projects", (req, res) => {
  const { sector } = req.query;

  if (sector) {
    projectsModule.getProjectsBySector(sector)
      .then(projects => {
        res.render("projects", { projects, sectors, activeSector: sector });
      })
      .catch(err => {
        res.status(404).render("404", {
          message: `No projects found for sector: ${sector}`
        });
      });
  } else {
    projectsModule.getAllProjects()
      .then(projects => {
        res.render("projects", { projects, sectors, activeSector: "" });
      })
      .catch(err => {
        res.render("500", { message: `Error: ${err}` });
      });
  }
});

// SINGLE PROJECT
app.get("/solutions/projects/:id", (req, res) => {
  const id = req.params.id;
  
  projectsModule.getProjectById(id)
    .then(project => {
      res.render("project", { project, sectors, activeSector: "" });
    })
    .catch(err => {
      res.status(404).render("404", {
        message: err
      });
    });
});

// ADD PROJECT - GET
app.get("/solutions/addProject", ensureLogin, (req, res) => {
  res.render("addProject");
});

// ADD PROJECT - POST
app.post("/solutions/addProject", ensureLogin, (req, res) => {
  projectsModule.addProject(req.body)
    .then(() => {
      res.redirect('/solutions/projects');
    })
    .catch(err => {
      res.render("500", { message: `Sorry, we have encountered the following error: ${err}` });
    });
});

// EDIT PROJECT - GET
app.get("/solutions/editProject/:id", ensureLogin, (req, res) => {
  projectsModule.getProjectById(req.params.id)
    .then(projectData => {
      res.render("editProject", { project: projectData });
    })
    .catch(err => {
      res.status(404).render("404", { message: err });
    });
});

// EDIT PROJECT - POST
app.post("/solutions/editProject", ensureLogin, (req, res) => {
  projectsModule.editProject(req.body.id, req.body)
    .then(() => {
      res.redirect('/solutions/projects');
    })
    .catch(err => {
      res.render("500", { message: `sorry, we have encountered the following error: ${err}` });
    });
});

// DELETE PROJECT
app.get("/solutions/deleteProject/:id", ensureLogin, (req, res) => {
  projectsModule.deleteProject(req.params.id)
    .then(() => {
      res.redirect('/solutions/projects');
    })
    .catch(err => {
      res.render("500", { message: `sorry, we have encountered the following error: ${err}` });
    });
});

// 404
app.use((req, res) => {
  res.status(404).render("404", {
    message: "sorry, we are unable to find what you're looking for."
  });
});

// Initialize and Start
projectsModule.initialize()
  .then(() => {
    app.listen(PORT, () => console.log(`Server running at ${PORT}`));
  })
  .catch(err => {
    console.log("Failed to initialize:", err);
  });