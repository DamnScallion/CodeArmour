# 🔥 Hello World Lint

A VS Code Extension enhances Code Security with AI-Driven Vulnerability Detection and Explanation

[![Open in Visual Studio Code](https://classroom.github.com/assets/open-in-vscode-718a45dd9cf7e7f842a935f5ebbe5719a5e09af4491e668f4dbf3b35d5cca122.svg)](https://classroom.github.com/online_ide?assignment_repo_id=15177175&assignment_repo_type=AssignmentRepo)

&nbsp;

# 🫡 IMPORTANT NOTES:
  - Our `backend` folder was deprecated. We won't use it anymore. I leave it there for you guys to take a look on it. Just in case you need any code from it. I will romove it tonight.

&nbsp;

# 🚀 Quick Start

### Environment Setup (Updated):

1. Install Node.js (Skip this step if you already have it):

   Ensure you have `Node.js v22.3.0` installed on your system. You can download and install it from VS Code official website(https://nodejs.org).

   (Rocommends) You can follow the instruction in this video (https://youtu.be/S8ovFOnB4Sg?si=z2t5tB7iquSPYsNn). Thw NVM is a better option for switching different node version. Would be a big help to avoid potenial npm install errors.

2. Install Dependencies, run the command below under `capstone-project-9900h16bhelloworld` path, you will see a `node_modules` folder been created:

   ```
   npm install
   ```

3. Compile your code, run the command below under `capstone-project-9900h16bhelloworld` path, you will see a `dist` folder been created:
   ```
   npm run watch
   ```

4. Install Python (Skip this step if you already have it):

   Ensure you have `Python 3.12.4` installed. You can download and install it from Python official website(https://www.python.org/).

5. Set Up a Virtual Environment for Python:

   - Ensure you are in `Python 3.12.4` enviroment. Run following command to check:
     ```
     python --version
     ```
   - Navigate to the `resources` Directory:
     ```
     cd resources
     ```
   - Create a virtual environment (MAKE SURE IT NAMES `.venv`) :
     ```
     python -m venv .venv
     ```
   - Activate the virtual environment:
     ```
     .\.venv\Scripts\activate    # Windows
     ```
     ```
     source .venv/bin/activate   # macOS/Linux
     ```
   - Run this command to install required packages:
     ```
     pip install -r requirements.txt
     ```

6. Run Your Extension:

   - Press `F5` (Mac OS: `fn + F5`) to open a new VS Code window with your extension loaded.
   - Take a look at your terminal `DEBUG CONSOLE`, all the process output should be shown within this tab.
   - The models and cwe zip files will take a few minitues to be downloaded, so don't interrupt the process.
   - The git submodules would be verified and updated automatically as well.

7. Once you finished above previous steps, our extension features should be shown on the new open window.



&nbsp;


# 👻 Git Sample Usage (DO THIS BEFORE EACH TIME YOU START WORKING):

Before you start working make sure the branch you are working on is up to date with the remote master (DONT CODE ON YOUR LOCAL MAIN)

Step 1: Update your local main branch

```
git checkout main # Switches to your local main branch
git pull origin main # Pulls the remote main to your local main
```

Step 2: Make a new feature branch if you are starting a new diff. If you already have a branch for this diff, skip this step

```
git branch luke-interface-content # Makes a new local branch called luke-interface-content
```

Step 3: Switch to your feature branch

```
git checkout luke-interface-content
```

Step 4: Merge your local main (which should now be updated with our remote main) into your feature branch

```
git merge main
```

Step 5: Resolve conflicts if there are conflicts

Step 6: code your feature, then commit your changes to your local feature branch

```
git status # This is optional. It will show you the files you have changed
git add . # This adds all changed files to your staging area
git commit -m "your commit message" # This commits your changes to your local feature branch
```

Step 7: When your diff is complete, push your changes to remote feature branch

```
git push origin luke-interface-content # This pushes your changes in your feature branch to the remote feature branch
```

Step 8: go onto github and make a pull request. Make sure to put a good description in the diff so others can see what the diff is doing. 
&nbsp;
