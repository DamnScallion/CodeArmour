import argparse
import asyncio
import torch
import pickle
import json
from transformers import RobertaModel, RobertaTokenizer
from mobert_model import MOBERT
from torch.utils.data import DataLoader
import random
import numpy as np
import os
import websockets

class Args:
    def __init__(self, **kwargs):
        self.__dict__.update(kwargs)

class InputFeatures(object):
    """A single training/test feature for an example."""
    def __init__(self, input_tokens, input_ids, cwe_type_label, cwe_id_label):
        self.input_tokens = input_tokens
        self.input_ids = input_ids
        self.cwe_type_label = cwe_type_label
        self.cwe_id_label = cwe_id_label

class CodeDataset(torch.utils.data.Dataset):
    def __init__(self, code_lines, tokenizer, cwe_label_map, type_label_map, args):
        self.examples = []
        cwe_type_label = next(iter(type_label_map.values()))[1]  # Dummy label for type
        cwe_id_label = next(iter(cwe_label_map.values()))[1]     # Dummy label for CWE ID
        for line in code_lines:
            self.examples.append(self.convert_examples_to_features(line, cwe_type_label, cwe_id_label, tokenizer, args))

    def __len__(self):
        return len(self.examples)

    def __getitem__(self, i):
        return torch.tensor(self.examples[i].input_ids), torch.tensor(self.examples[i].cwe_type_label).float(), torch.tensor(self.examples[i].cwe_id_label).float()

    def convert_examples_to_features(self, func, cwe_type_label, cwe_id_label, tokenizer, args):
        code_tokens = tokenizer.tokenize(str(func))[:args.block_size-3]
        source_tokens = [tokenizer.cls_token] + code_tokens + [tokenizer.cls_type_token] + [tokenizer.sep_token]
        source_ids = tokenizer.convert_tokens_to_ids(source_tokens)
        padding_length = args.block_size - len(source_ids)
        source_ids += [tokenizer.pad_token_id] * padding_length
        return InputFeatures(source_tokens, source_ids, cwe_type_label, cwe_id_label)

async def classify_vulnerable_lines(args, model, tokenizer, code_lines, cwe_label_map=None, type_label_map=None):
    test_dataset = CodeDataset(code_lines, tokenizer, cwe_label_map, type_label_map, args)
    test_dataloader = DataLoader(test_dataset, batch_size=1, num_workers=0)

    print(f"***** Classifying *****")
    model.eval()

    vulnerable_lines = []

    for i, batch in enumerate(test_dataloader):
        (input_ids, _, _) = [x.to(args.device) for x in batch]
        with torch.no_grad():
            cwe_id_prob, cwe_type_prob = model(input_ids=input_ids, cwe_label_map=cwe_label_map)
            cwe_id_pred = torch.argmax(cwe_id_prob, axis=1).cpu().numpy()[0]
            cwe_id_label = [k for k, v in cwe_label_map.items() if v[0] == cwe_id_pred][0]

            if cwe_id_label != "CWE-Other":
                vulnerable_lines.append((i, code_lines[i], cwe_id_label))

    return vulnerable_lines

async def detect_vulnerability(websocket, path):
    args = Args(
        output_dir="./saved_models",
        model_name="mo_model.bin",
        model_type="roberta",
        tokenizer_name="microsoft/codebert-base",
        model_name_or_path="microsoft/codebert-base",
        block_size=512,
        seed=123456,
        device=torch.device("cpu"),
        n_gpu=0
    )

    # Set seed
    random.seed(args.seed)
    np.random.seed(args.seed)
    torch.manual_seed(args.seed)
    if args.n_gpu > 0:
        torch.cuda.manual_seed_all(args.seed)

    # Load the cwe and type label maps
    with open("./cwe_label_map.pkl", "rb") as f:
        cwe_label_map = pickle.load(f)
    with open("./type_label_map.pkl", "rb") as f:
        type_label_map = pickle.load(f)

    # Load tokenizer and model
    tokenizer = RobertaTokenizer.from_pretrained(args.tokenizer_name)
    tokenizer.add_tokens(["<cls_type>"])
    tokenizer.cls_type_token_id = tokenizer.encode("<cls_type>", add_special_tokens=False)[0]
    tokenizer.cls_type_token = "<cls_type>"

    roberta = RobertaModel.from_pretrained(args.model_name_or_path)
    roberta.resize_token_embeddings(len(tokenizer))

    model = MOBERT(roberta=roberta, tokenizer=tokenizer, num_cwe_id=len(cwe_label_map), num_cwe_types=len(type_label_map), args=args)
    checkpoint_prefix = f'checkpoint-best-acc/{args.model_name}'
    output_dir = os.path.join(args.output_dir, '{}'.format(checkpoint_prefix))
    state_dict = torch.load(output_dir, map_location=args.device)
    model.load_state_dict(state_dict, strict=False)
    model.to(args.device)

    code = await websocket.recv()
    print(f"Received code: {code}")
    code_lines = code.strip().split('\n')
    print("code_lines", code_lines)
    vulnerable_lines = await classify_vulnerable_lines(args, model, tokenizer, code_lines, cwe_label_map, type_label_map)
    # print(vulnerable_lines)
    # for line_num, line, cwe_id in vulnerable_lines:
    #     print(f"Line {line_num + 1}: {line} (CWE: {cwe_id})")
    await websocket.send(json.dumps(vulnerable_lines))
    print("Sent vulnerable lines to client.")

async def main():
    start_server = websockets.serve(detect_vulnerability, "localhost", 8765)
    await start_server
    print("Server started at ws://localhost:8765")
    await asyncio.Future()

if __name__ == "__main__":
    asyncio.run(main())
