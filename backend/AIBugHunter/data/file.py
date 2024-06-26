import pandas as pd
import os

base_path = '/Users/tiffanyleung/Desktop/2024 term 2/capstone-project-9900h16bhelloworld/backend/AIBugHunter/data'
input_files = ['train.csv','test.csv', 'val.csv']

for file in input_files:
    file_path = os.path.join(base_path, file)
    df = pd.read_csv(file_path, nrows=100)
    df.to_csv(file_path, index=False)