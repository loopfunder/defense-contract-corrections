"""Reduce an official prime contract CSV to signed dollar fields only. No network access."""
import csv, hashlib, re, sys
from decimal import Decimal
from pathlib import Path
from io import StringIO

def extract(source):
    fields=['modification_number','action_date','federal_action_obligation','base_and_exercised_options_value','base_and_all_options_value']
    rows=[]
    for row in csv.DictReader(StringIO(source.decode('utf-8-sig'))):
        mod=row['modification_number']
        if (row['award_id_piid']!='W912DR19C0013' or
            row['contract_transaction_unique_key']!=f'9700_-NONE-_W912DR19C0013_{mod}_-NONE-_0' or
            not re.fullmatch(r'0|[AP]\d{5}',mod)):
            raise ValueError('Unexpected contract, transaction key or modification ID')
        item=[row[k] for k in fields]
        if not all(re.fullmatch(r'-?\d+\.\d\d',x) for x in item[2:]):
            raise ValueError('Expected exact dollar amounts, including cents')
        if mod in ('A00078','A00079'):
            description=row['transaction_description']
            match=re.search(r'CONTRACT AMOUNT DECREASED \(\$([\d,.]+)\)', description.upper())
            if not match or Decimal(match[1].replace(',',''))!=-Decimal(item[2]):
                raise ValueError('Changed financial description for '+mod)
            print(mod,'description SHA-256',hashlib.sha256(description.encode()).hexdigest())
        rows.append(item)
    if len(rows)!=99 or len(set(r[0] for r in rows))!=99:
        raise ValueError('Different version or count. Review before comparing.')
    stream=StringIO()
    w=csv.writer(stream,lineterminator='\n')
    w.writerow(fields)
    w.writerows(sorted(rows,key=lambda r:(r[1],r[0])))
    return stream.getvalue().encode()

if __name__ == '__main__':
    raw=Path(sys.argv[1]).read_bytes()
    data=extract(raw)
    with Path(sys.argv[2]).open('xb') as f:
        f.write(data)
    print('Input SHA-256',hashlib.sha256(raw).hexdigest())
    print('Extract SHA-256',hashlib.sha256(data).hexdigest())
