let express = require('express');
let router = express.Router();
let mongoose = require("mongoose")
let kanban = require("../models/kanban_board")

// We need to first check if the user has authenticated locally or through GitHub/Google.
function requireAuth(req, res, next){

    // If they are not authenticated, redirect them into the login screen.
    if(!req.isAuthenticated()){
        return res.redirect('/login')
    }
    next(); // Otherwise, pass it into the next middleware function for control.
} 
router.use(requireAuth)

// Read Operation to get the board
router.get("/boards", async(req, res, next) => {
    try{

        /* 
            From the Board mode, we find the board through Mongoose using the user's ID.
            For security purposes, we are only showing the user's board. 
        */ 
        const userBoard = await kanban.find({
            boardOwner: req.user._id
        });

        // Render the boards page
        res.render("kanban/boards", {
            title:          "Board",
            userBoard:      userBoard,
            displayName:    req.user ? req.user.displayName:"", // If the user does has not authenticated, we shouldn't show a displayName.
            boardOwner:     req.user._id, // Obtain the user ID.
        })
    }
    catch(err){
        console.log(err)

        /* 
            When an error is caught trying to read the board, we can assume that a board hasn't been created at all and
            the schema is trying to read something undefined. To divert this issue, supply userBoard with an empty array.
        */
        res.render("kanban/boards", {
            title: "Boards",
            userBoard: [], 
            error: "Error on Server"
        })
    }
})

// Create GET operation for Columns, which also initiates the board that the user will use.
router.get("/addcolumn", async(req, res, next) => {
    try{
        /* 
            From the Board mode, we find the board through Mongoose using the user's ID.
            For security purposes, we are only showing the user's board. 
        */         
        const userBoard = await kanban.find({
            boardOwner: req.user._id
        });

        // Render the addnew.ejs file.
        res.render("kanban/addnew", {
            title:          "Add a Column",
            displayName:    req.user ? req.user.displayName:"", // If the user does has not authenticated, we shouldn't show a displayName.
            boardOwner:     req.user._id, // Check for the user's ID in the request
            boardTitleExists: userBoard[0] === undefined ? false : true // This is passed, because if the user is creating a new board, that means the board title doesn't exist and is undefined. 
        })

    } catch(err) {
        console.log(err)
        res.render("kanban/addnew", {
            title: "Error!",
            error: err
        })
    }
})

// Create POST operation for adding columns
router.post("/addcolumn", async(req, res, next) => {
    try{

        // The "board" in this sense is the singular DB entry the user makes, hence we only need to find the first document from the user ID.
        let kanbanBoard = await kanban.findOne({
            boardOwner: req.user._id
        });
        
        // If the DB entry for this user's board exists
        if(kanbanBoard){

            /* 
                We can then add the deried column Name to the kanbanColumn array in the schema. 
                https://www.w3schools.com/jsref/jsref_concat_array.asp 
            */
            kanbanBoard.kanbanColumn = kanbanBoard.kanbanColumn.concat({
                kanbanColumnName: req.body.kColName, // Some element in the HTML body, using value="kColName" 
            })
            await kanban.updateOne(
                {boardOwner: req.user._id}, // Filter Condition
                kanbanBoard                 // Update Condition
            )
        
        // Otherwise, they do not have a board.
        } else {
            
            // Initiate a new board using the schema properties
            kanbanBoard = kanban({
                boardOwner: req.user._id,
                boardName: req.body.kBoardTitle, // Some element in the HTML body, using value="kBoardTitle"
                kanbanColumn: [{
                    kanbanColumnName: req.body.kColName // Some element in the HTML body, using value="kColName"
                }]
            })  
            await kanban.create(kanbanBoard) // Creates the document of the board itself.     
        }
        res.redirect("/boards") // As a response to POST, redirect back into the boards page. 

    } catch(err) {
        console.log(err)
        res.render("kanban/addnew", {
            title: "Error!",
            error: err
        })
    }
})

// Create GET operation for adding a task.
router.get("/addtask/column/:id", async(req, res, next) => {
    try{

        /* 
            This operation requires three things, the columnId, the board, and the column to edit.
            In this case:
                colID is supplied from the parameter in the subdomain (":id");
                boardToFind is the singular document entry based on user ID; and
                colToEdit is a variable that will reference the board's column.
        */
        const colID = req.params.id
        let boardToFind = await kanban.findOne({
            boardOwner: req.user._id
        }) 
        let colToEdit;

        // Because there can be *multiple* columns in the kanbanColumn array, loop through them.
        for(let i = 0; i < boardToFind.kanbanColumn.length; i++){
            if(boardToFind.kanbanColumn[i]._id.toString() == colID){ // The ID in JS is returned as an object instead of a string.
                colToEdit = boardToFind.kanbanColumn[i] // Reference the column we want to edit.
            }
        }

        // Render the addtask.ejs file.
        res.render("kanban/addtask", {
            title: "Add a Task",
            colToEdit: colToEdit, // Supply the page with the colToEdit variable for EJS to handle.
            displayName: req.user ? req.user.displayName:"",
            boardOwner: req.user._id
        })

    } catch(err) {
        console.log(err)
        res.render("kanban/addtask", {
            title: "Error!",
            error: err
        })
    }
})

// Create POST operation for adding a task.
router.post("/addtask/column/:id", async(req, res, next) => {
    try{
        /* 
            This operation requires three things, the columnId, the board, and the column to edit.
            In this case:
                colID is supplied from the parameter in the subdomain (":id");
                boardToFind is the singular document entry based on user ID; and
                colToEdit is a variable that will reference the board's column.
        */        
        const colID = req.params.id
        let boardToFind = await kanban.findOne({
            boardOwner: req.user._id
        }) 
        let colToEdit;

        // Because there can be *multiple* columns in the kanbanColumn array, loop through them.
        for(let i = 0; i < boardToFind.kanbanColumn.length; i++){
            if(boardToFind.kanbanColumn[i]._id.toString() == colID){ // ObjectID is obtained by default. Must turn into a string
                colToEdit = boardToFind.kanbanColumn[i]
            }
        }
        // Then, onnce the column has been found, concatenate the result to the kanbanColumn's kanbanTask array.
        colToEdit.kanbanTask = colToEdit.kanbanTask.concat({
            kanbanTaskName: req.body.kColTask,       // Some element in the HTML body, using value="kColTask"
            description:    req.body.kColDescription // Some element in the HTML body, using value="kColDescription"  
        })
        await kanban.findByIdAndUpdate({
                // This is the filter condition. For security purposes, we must make sure the person updating is *NOT* another person.
                _id: boardToFind._id, 
                boardOwner: req.user._id // From the request, check the user's ID. 
            }, 
            {kanbanColumn: boardToFind.kanbanColumn} // Edit the column accordingly with the modified array
        )
        res.redirect("/boards")

    } catch(err) {
        console.log(err)
        res.render("kanban/addtask", {
            title: "Error!",
            error: err
        })
    }
})

// Update GET operation for updating tasks
router.get("/updatetask/column/:colID/task/:taskID", async(req, res, next) => {
    try{

        // We only need two variables, the Column ID and the Task ID.
        const colID = req.params.colID
        const taskID = req.params.taskID

        // Find the singular board document based on the user's ID
        let boardToFind = await kanban.findOne({
            boardOwner: req.user._id
        }) 
        let colToEdit; // This is a variable that will be used to reference the column we want to edit.

        // Because there can be *multiple* columns in the kanbanColumn array, loop through them.
        for(let i = 0; i < boardToFind.kanbanColumn.length; i++){
            if(boardToFind.kanbanColumn[i]._id.toString() == colID){ // The ID in JS is returned as an object instead of a string.
                colToEdit = boardToFind.kanbanColumn[i] // Reference the column
            }
        }

        // Use a find operation to then find the task object from the schema, and compare it to the task that we want to modify.
        let colTask = colToEdit.kanbanTask.find(
            task => task._id.toString() == taskID // TaskID from Schema == taskID we supplied in the domain
        )

        // Render the edit.ejs file
        res.render("kanban/edit", {
            title: "Update a Task", 
            colTask: colTask, // Supply the task needed to be handled by EJS
            displayName: req.user ? req.user.displayName:"", 
            boardOwner: req.user._id
        })

    } catch(err) {
        console.log(err)
        res.render("kanban/addnew", {
            title: "Error!",
            error: err
        })
    }
})

// Update POST operation for updating tasks
router.post("/updatetask/column/:colID/task/:taskID", async(req, res, next) => {
    try{

        // We only need two variables, the Column ID and the Task ID.
        const colID = req.params.colID
        const taskID = req.params.taskID

        // Find the singular board document based on the user's ID
        let boardToFind = await kanban.findOne({
            boardOwner: req.user._id
        }) 
        let colToEdit; // This is a variable that will be used to reference the column we want to edit.

        // Because there can be *multiple* columns in the kanbanColumn array, loop through them.
        for(let i = 0; i < boardToFind.kanbanColumn.length; i++){
            if(boardToFind.kanbanColumn[i]._id.toString() == colID){ // The ID in JS is returned as an object instead of a string.
                colToEdit = boardToFind.kanbanColumn[i] // Reference the column
            }
        }

        // Use a find operation to then find the task object from the schema, and compare it to the task that we want to modify.
        let colTask = colToEdit.kanbanTask.find(
            task => task._id.toString() == taskID // TaskID from Schema == taskID we supplied in the domain
        )

        // We only need to call 'colTask' and its properties because it directly references the kanbanTask array.
        colTask.kanbanTaskName = req.body.kColTask
        colTask.description    = req.body.kColDescription

        await kanban.findByIdAndUpdate({
                // This is the filter condition. For security purposes, we must make sure the person updating is *NOT* another person.
                _id: boardToFind._id, 
                boardOwner: req.user._id
            }, 
            {kanbanColumn: boardToFind.kanbanColumn} // Edit the column accordingly with the modified array
        )
        res.redirect("/boards")

    } catch(err) {
        console.log(err)
        res.render("kanban/addnew", {
            title: "Error!",
            error: err
        })
    }
})

// Update GET Operation for the column name
router.get("/updatecolname/column/:colID", async(req, res, next) => {
    try{
        // Only need the columnID to check.
        const colID = req.params.colID

        // Find the singular board document based on the user's ID
        let boardToFind = await kanban.findOne({
            boardOwner: req.user._id
        })
        let colToEdit; // This is a variable that will be used to reference the column we want to edit.

        // Because there can be *multiple* columns in the kanbanColumn array, loop through them.
        for(let i = 0; i < boardToFind.kanbanColumn.length; i++){
            if(boardToFind.kanbanColumn[i]._id.toString() == colID){ // The ID in JS is returned as an object instead of a string.
                colToEdit = boardToFind.kanbanColumn[i] // Reference the column
            }
        }

        // Render the edit_colname.ejs file
        res.render("kanban/edit_colname", {
            title: "Update the Column Name",
            colName: colToEdit.kanbanColumnName, // Supply the file with the variable needed to edit, which will be handled by EJS when defined in the file.
            displayName: req.user ? req.user.displayName:"",
            boardOwner: req.user._id
        })

    } catch(err) {
        console.log(err)
        res.render("kanban/addnew", {
            title: "Error!",
            error: err
        })
    }
})

// Update POST Operation for the column name
router.post("/updatecolname/column/:colID", async(req, res, next) => {
    try{
        // Only need the columnID to check.
        const colID = req.params.colID

        // Find the singular board document based on the user's ID
        let boardToFind = await kanban.findOne({
            boardOwner: req.user._id
        })
        let colToEdit; // This is a variable that will be used to reference the column we want to edit.

        // Because there can be *multiple* columns in the kanbanColumn array, loop through them.
        for(let i = 0; i < boardToFind.kanbanColumn.length; i++){
            if(boardToFind.kanbanColumn[i]._id.toString() == colID){ // The ID in JS is returned as an object instead of a string.
                colToEdit = boardToFind.kanbanColumn[i] // Reference the column
            }
        }

        // We only need to call 'colTask' and its properties because it directly references the kanbanTask array.
        colToEdit.kanbanColumnName = req.body.kColName

        await kanban.findByIdAndUpdate({
                // This is the filter condition. For security purposes, we must make sure the person updating is *NOT* another person.
                _id: boardToFind._id, 
                boardOwner: req.user._id
            },  
            {kanbanColumn: boardToFind.kanbanColumn} // Edit the column accordingly with the modified array
        )
        res.redirect("/boards") // Redirect to the boards page

    } catch(err) {
        console.log(err)
        res.render("kanban/addnew", {
            title: "Error!",
            error: err
        })
    }
})

// Update GET operation for the Board Name
router.get("/updateboardname/board/:boardID", async(req, res, next) => {
    try{
        /* 
            You may have noticed that no variables were used to get the boardID.
            We actually do not need to get the board ID and in the rendered file we can call the first index from that board document.

            ":boardID" is just an identifier.
        */

        // Find the singular board document based on the user's ID
        let boardToFind = await kanban.findOne({
            boardOwner: req.user._id
        })

        res.render("kanban/edit_boardname", {
            title: "Update the Board Title",
            boardName: boardToFind.boardName, // Supply a variable for the board's name, to be handled in EJS.
            
            displayName: req.user ? req.user.displayName:"",
            boardOwner: req.user._id
        })

    } catch(err) {
        console.log(err)
        res.render("kanban/edit_boardname", {
            title: "Error!",
            error: err
        })
    }
})

router.post("/updateboardname/board/:boardID", async(req, res, next) => {
    try{
        // Find the singular board document based on the user's ID
        let boardToFind = await kanban.findOne({
            boardOwner: req.user._id
        })

        // We only need to call 'colTask' and its properties because it directly references the kanbanTask array.
        boardToFind.boardName = req.body.kTitle

        await kanban.findByIdAndUpdate({
                // This is the filter condition. For security purposes, we must make sure the person updating is *NOT* another person.
                _id: boardToFind._id, 
                boardOwner: req.user._id
            }, 
            {boardName: boardToFind.boardName}
        )
        res.redirect("/boards") // Redirect to the boards page

    } catch(err) {
        console.log(err)
        res.render("kanban/edit_boardname", {
            title: "Error!",
            error: err
        })
    }
})

// Delete operation for entire board (the DB entry)
router.get("/deleteboard/:id", async(req, res, next) => {
    try{

        // Obtain the board we want to delete by getting its ID.
        let boardID  = req.params.id

        // Using Mongoose deleteOne(), delete the specific board
        await kanban.deleteOne({
                _id: boardID,
                boardOwner: req.user._id // Check if the requesting user is the one that owns the board.
            }
        )
        await res.redirect("/boards") // Redirect to the boards page

    } catch(err) {
        console.log(err)
        res.render("kanban/boards", {
            title: "Error!",
            error: err
        })        
    }
})

// Delete Entire Column
router.get("/deletecolumn/:id", async(req, res, next) => {
    try{
        // Only need the columnID to check.
        let colID  = req.params.id

        // Find the singular board document based on the user's ID
        let boardToFind = await kanban.findOne({
            boardOwner: req.user._id
        })

        // From the column, filter all of the columns out that do not have a specific column ID.
        boardToFind.kanbanColumn = boardToFind.kanbanColumn.filter(
            column => column._id.toString() != colID // The ID in JS is returned as an object from the schema instead of a string.
        )

        await kanban.findByIdAndUpdate({
                // This is the filter condition. For security purposes, we must make sure the person updating is *NOT* another person.
                _id: boardToFind._id, 
                boardOwner: req.user._id
            }, 
            {kanbanColumn: boardToFind.kanbanColumn} // Update the column accordingly with the filtered array
        )
        res.redirect("/boards") // Redirect to the boards page

    } catch(err) {
        console.log(err)
        res.render("kanban/boards", {
            title: "Error!",
            error: err
        })        
    }
})

// Delete Specific Task
router.get("/deletetask/column/:colID/task/:taskID", async(req, res, next) => {
    try{
        // We only need two variables, the Column ID and the Task ID.
        let colID  = req.params.colID
        let taskID = req.params.taskID

        // Find the singular board document based on the user's ID
        let boardToFind = await kanban.findOne({
            boardOwner: req.user._id
        })
        let colToEdit; // This is a variable that will be used to reference the column we want to edit.

        // Because there can be *multiple* columns in the kanbanColumn array, loop through them.
        for(let i = 0; i < boardToFind.kanbanColumn.length; i++){
            if(boardToFind.kanbanColumn[i]._id.toString() == colID){ // Object is obtained by default. Must turn into a string
                colToEdit = boardToFind.kanbanColumn[i] // Reference the column
            }
        }

        // From the column, filter all of the columns out that do not have a specific column ID
        colToEdit.kanbanTask = colToEdit.kanbanTask.filter(
            task => task._id.toString() != taskID // The ID in JS is returned as an object from the schema instead of a string.
        )

        await kanban.findByIdAndUpdate({
                // This is the filter condition. For security purposes, we must make sure the person updating is *NOT* another person.
                _id: boardToFind._id, 
                boardOwner: req.user._id
            }, 
            {kanbanColumn: boardToFind.kanbanColumn} // Update the column accordingly with the filtered array
        )
        res.redirect("/boards") // Redirect to the boards page

    } catch(err) {
        console.log(err)
        res.render("kanban/boards", {
            title: "Error!",
            error: err
        })        
    }
})

// Expose the router out of this module
module.exports = router;