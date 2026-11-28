# Storage MinIO

| Campo | Valor |
|-------|--------|
| Pasta | `TSK-005-storage-minio` |
| TSK | [`TSK-005`](../../../7.tasks.md) |
| Origem | storage |
| Pai | [`TSK-001`](../README.md) |

## Entradas

- Componentes `StorageModule` · tech (MinIO disco local) · TSK-002/004

## Execução

- Porta `ObjectStorage` + `MinioAdapter` (S3 SDK): put · delete · signedGetUrl (TTL 1h)
- Config via env (`MINIO_*` · `MINIO_DATA_DIR`)
- Unitário do adapter com double ou MinIO de compose

## Saídas

- Objeto gravado no data dir local; URL assinada GET válida

## Documentação

- [`componentes`](../../../docs/backend/componentes-arquiteturais.md) · tech
