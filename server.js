require("dotenv").config();
const connectDb = require("./config/dbCOnnection");
const app = require("./app");

connectDb();
const port = process.env.PORT || 5002;

app.listen(port, () => {
    console.log(`Server running on port ${port}`);
});
