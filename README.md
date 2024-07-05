# 🔥 Hello World Lint

A VS Code Extension enhances Code Security with AI-Driven Vulnerability Detection and Explanation

[![Open in Visual Studio Code](https://classroom.github.com/assets/open-in-vscode-718a45dd9cf7e7f842a935f5ebbe5719a5e09af4491e668f4dbf3b35d5cca122.svg)](https://classroom.github.com/online_ide?assignment_repo_id=15177175&assignment_repo_type=AssignmentRepo)

&nbsp;

# 🚀 Quick Start

### Frontend (VS Code Extension) Setup:

1. Install Node.js:

   Ensure you have `Node.js v22.3.0` installed on your system. You can download and install it from VS Code official website(https://nodejs.org).

   (Rocommends) You can follow the instruction in this video (https://youtu.be/S8ovFOnB4Sg?si=z2t5tB7iquSPYsNn). Thw NVM is a better option for switching different node version. Would be a big help to avoid potenial npm install errors.

2. Navigate to the VS Code Extension Directory:

   ```
   cd frontend
   ```

   ```
   code .
   ```

3. Install Dependencies:

   ```
   npm install
   ```

4. Develop Your Extension:

   Edit src/extension.ts to set up the VS Code extension API and commands.

5. Run and Debug Your Extension:

   - Press `F5` (Mac OS: `fn + F5`) to open a new VS Code window with your extension loaded.
   - Run the `Hello World` command from the Command Palette `Ctrl + Shift + P` (Mac OS: `Command + Shift + P`) in the new window
   - Output will result in a VS Code Information Message (default): Hello World
   - You can play around by changing stuffs inside src/extension.ts:

&nbsp;

### Backend Setup:

1. Install Python:

   Ensure you have `Python 3.12.4` installed. You can download and install it from Python official website(https://www.python.org/).

   (Rocommends) Using `Anaconda Navigator` instead. You can download and install it from (https://www.anaconda.com/products/navigator).

2. Set Up a Virtual Environment:

   - Ensure you are in `Python 3.12.4` enviroment. Run following command to check:
     ```
     python --version
     ```
   - Navigate to the backend Directory:
     ```
     cd backend
     ```
   - Create a virtual environment:
     ```
     python -m venv venv
     ```
   - Activate the virtual environment:
     ```
     .\venv\Scripts\activate    # Windows
     ```
     ```
     source venv/bin/activate   # macOS/Linux
     ```

3. Install Necessary Libraries:

   3.1. Run this command to install required packages.

   ```
   pip install -r requirements.txt
   ```

   3.2. In case you need to install any new package to the project.
   For example, install opencv-python in your local virtual environment. Run this command in your terminal:

   ```
   pip install opencv-python
   ```

   3.3. Then run this command to freeze all virtual environment installed packages:

   ```
   pip freeze > requirements.txt
   ```

   Then use the Git tool to commit and push your requirements.txt to our GitHub Repo. So everyone can share the up-to-date packages.

   3.4. Repeat `3.1.` to keep all your Python packages up to date in your local virtual environment.

&nbsp;


# 👻Git Sample Usage (DO THIS BEFORE EACH TIME YOU START WORKING):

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

# 🔧Setting up Git LFS (Git Large File Storage)

1. Install Git LFS: If you haven't already installed Git LFS, you can download it from https://git-lfs.github.com/. After downloading, run the installation.
2. Initialize Git LFS in Your Repository: Navigate to your local repository in your terminal and run the following command:
   ```
   git lfs install
   ```
3. Track Large Files with Git LFS: Before adding and committing your large files, you need to track all .pth files, you can run:
   ```
   git lfs track "*.pth"
   ```
4. Git add, commit and push your code to the repo.

&nbsp;

# 🫡 Environment Update

To fix the large file issue, I just set up a drive folder [https://drive.google.com/drive/folders/1kV9DF_RnYEYQppYiZwIv7P_DeaLMyrVo?usp=sharing](url) to place datasets and model. Then I replaced the bash script in `download_data.sh` and `download_model.sh` with my share links.

### Backend

The `gdown` package has been updated to `gdown==5.2.0` in requirements.txt. Please follow the instructions:

- Step 1: Update environment
  ```
  cd backend
  pip install -r requirements.txt
  ```
- Step 2: Download the dataset
  ```
  cd data
  sh download_data.sh
  ```
- Step 3: Download the model
  ```
  cd rq1_cwe_id_cls/mo_bert/saved_models/checkpoint-best-acc
  sh download_model.sh
  ```
- Step 4: Run classification.py
  ```
  cd rq1_cwe_id_cls/mo_bert/
  python classification.py
  ```

### Frontend

Reset your frontend environment with the following steps:

- Step 1: Enter the frontend directory
  ```
  cd frontend
  ```
- Step 2: Remove previous install packages
  ```
  rm -rf node_modules
  ```
- Step 3: Reinstall new packages
  ```
  npm install
  ```
- Step 4: Run our VS Code Extension
  - Just hit `fn + F5` on your keyboard (for Mac OS)
  - Just hit `F5` on your keyboard (for Windows)
