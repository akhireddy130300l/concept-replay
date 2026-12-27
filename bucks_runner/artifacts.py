from pathlib import Path
import hashlib,json,zipfile
CONTRACT=json.loads((Path(__file__).parent/'contract.json').read_text())
def verify_archive(path,destination):
    if hashlib.sha256(Path(path).read_bytes()).hexdigest()!=CONTRACT['archive_sha256']:raise ValueError('archive hash mismatch')
    root=Path(destination).resolve();root.mkdir(parents=True,exist_ok=True)
    with zipfile.ZipFile(path) as z:
        infos=z.infolist();total=sum(i.file_size for i in infos)
        if total>5*1024**3 or len(infos)>50000:raise ValueError('archive limits exceeded')
        for i in infos:
            target=(root/i.filename).resolve()
            if not target.is_relative_to(root) or (i.external_attr>>16)&0o170000==0o120000:raise ValueError('unsafe archive member')
        # Extract only verified inference members; offline data and scripts stay in archive.
        paths={}
        for name,digest in CONTRACT['members'].items():
            matches=[i for i in infos if Path(i.filename).name==name]
            if len(matches)!=1:raise ValueError('missing or ambiguous member: '+name)
            if matches[0].file_size>512*1024**2:raise ValueError('oversized inference member')
            content=z.read(matches[0]);
            if hashlib.sha256(content).hexdigest()!=digest:raise ValueError('member hash mismatch: '+name)
            target=root/name;target.write_bytes(content);paths[name]=target
    return paths
