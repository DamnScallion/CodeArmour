import pandas as pd
import numpy as np
from transformers import RobertaTokenizer, EncoderDecoderModel
from torch.utils.data import DataLoader, Dataset
from transformers import AdamW, get_linear_schedule_with_warmup


tokenizer = RobertaTokenizer.from_pretrained('microsoft/codebert-base')
model = EncoderDecoderModel.from_encoder_decoder_pretrained('microsoft/codebert-base', 'microsoft/codebert-base')

class InputFeatures(object):
    def __init__(self,input_tokens,input_ids, descs):
        self.input_tokens = input_tokens
        self.input_ids = input_ids
        self.cwe_ids = cwe_ids
        self.descs = descs

def convert_examples_to_features(func, cwe_id, desc, tokenizer, args):
    
    code_tokens = tokenizer.tokenize(str(func))[:args.block_size-2]
    source_tokens = [tokenizer.cls_token] + code_tokens + [tokenizer.sep_token]
    source_ids = tokenizer.convert_tokens_to_ids(source_tokens)
    padding_length = args.block_size - len(source_ids)
    source_ids += [tokenizer.pad_token_id] * padding_length
    return InputFeatures(source_tokens, source_ids, cwe_id, desc)


class CodeToTextDataset(Dataset):
    def __init__(self, tokenizer, args, file_type):
        if file_type == "train":
            file_path = args.train_data_file
        elif file_type == "eval":
            file_path = args.eval_data_file
        elif file_type == "test":
            file_path = args.test_data_file

        self.examples = []
        df = pd.read_csv(file_path)
        funcs = df["func_before"].tolist()
        cwe_ids = df["CWE_ID"].tolist()
        descs = df["C3_Explanation_of_Vulnerability_In_Context"].tolist()
        for i in tqdm(range(len(funcs))):
            self.examples.append(convert_examples_to_features(funcs[i], cwe_ids[i], descs[i], tokenizer, args))
        if file_type == "train":
            for example in self.examples[:3]:
                    logger.info("*** Example ***")
                    logger.info("desc: {}".format(example.desc))
                    logger.info("input_tokens: {}".format([x.replace('\u0120','_') for x in example.input_tokens]))
                    logger.info("input_ids: {}".format(' '.join(map(str, example.input_ids))))

    def __len__(self):
        return len(self.data)

    def __getitem__(self, idx):
        df = pd.read_csv(file_path)
        code = df["func_before"][idx]
        text = df["C3_Explanation_of_Vulnerability_In_Context"][idx]
        cwe_id = df["CWE_ID"][idx]
        
        code_enc = self.tokenizer(code, max_length=self.max_len, padding='max_length', truncation=True, return_tensors="pt")
        text_enc = self.tokenizer(text, max_length=self.max_len, padding='max_length', truncation=True, return_tensors="pt")
        cwe_id_enc = self.tokenizer(cwe_id, max_length=self.max_len, padding='max_length', truncation=True, return_tensors="pt")

        return {
            'input_ids': code_enc['input_ids'].squeeze(),
            'attention_mask': code_enc['attention_mask'].squeeze(),
            'desc': text_enc['input_ids'].squeeze(),
            'cwe_id': cwe_id_enc['input_ids'].squeeze()
        }



def train(train_dataset, model, args, tokenizer):
    
    # build dataloader
    train_dataset = CodeToTextDataset(tokenizer, args, file_type='train')
    train_sampler = RandomSampler(train_dataset)
    train_dataloader = DataLoader(train_dataset, sampler=train_sampler, batch_size=args.train_batch_size, num_workers=0)
    
    args.max_steps = args.epochs * len(train_dataloader)
    # evaluate the model per epoch
    args.save_steps = len(train_dataloader)
    args.warmup_steps = args.max_steps // 5

    device = torch.device("cuda" if torch.cuda.is_available() else "cpu")
    model.to(device)

    optimizer = AdamW(model.parameters(), lr=5e-5)
    epochs = 2
    total_steps = len(train_loader) * epochs
    scheduler = get_linear_schedule_with_warmup(optimizer, num_warmup_steps=0, num_training_steps=total_steps)

    for epoch in range(epochs):
        model.train()
        for batch in train_loader:
            input_ids = batch['input_ids'].to(device)
            attention_mask = batch['attention_mask'].to(device)
            cwe_ids = batch['cwe_ids'].to(device)
            descs = batch['descs'].to(device)
            
            outputs = model(input_ids=input_ids, attention_mask=attention_mask, cwe_ids=cwe_ids, labels=descs)
            loss = outputs.loss
            
            optimizer.zero_grad()
            loss.backward()
            optimizer.step()
            scheduler.step()
            
            print(f'Epoch: {epoch}, Loss: {loss.item()}')


def evaluate(val_dataset, model, args, tokenizer):
    val_dataset = CodeToTextDataset(tokenizer, args, file_type='eval')
    val_sampler = SequentialSampler(eval_dataset)
    train_dataloader = DataLoader(val_dataset, sampler=val_sampler, batch_size=args.val_batch_size, num_workers=0)
    
    val_loader = DataLoader(val_dataset, batch_size=8, shuffle=False)

    model.eval()
    total_loss = 0
    for batch in val_loader:
        input_ids = batch['input_ids'].to(device)
        attention_mask = batch['attention_mask'].to(device)
        descs = batch['descs'].to(device)
        
        with torch.no_grad():
            outputs = model(input_ids=input_ids, attention_mask=attention_mask, labels=descs)
            loss = outputs.loss
            total_loss += loss.item()

    print(f'Validation Loss: {total_loss / len(val_loader)}')
    

def generate_text(model, tokenizer, code, max_len=512):
    model.eval()
    input_enc = tokenizer(code, max_length=max_len, padding='max_length', truncation=True, return_tensors="pt")
    input_ids = input_enc['input_ids'].to(device)
    attention_mask = input_enc['attention_mask'].to(device)
    
    with torch.no_grad():
        outputs = model.generate(input_ids=input_ids, attention_mask=attention_mask, max_length=max_len)
    
    return tokenizer.decode(outputs[0], skip_special_tokens=True)





