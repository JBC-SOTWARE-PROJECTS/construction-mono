import { gql, useQuery } from "@apollo/client";
import { ProCard } from "@ant-design/pro-components";
import { Alert, Table } from "antd";
import type { ColumnsType } from "antd/es/table";
import moment from "moment";
import { useMemo } from "react";

interface PettyCashLine {
  id: string;
  amount?: number | string | null;
  remarks?: string | null;
  transType?: { description?: string | null } | null;
  pettyCash?: {
    pcvNo?: string | null;
    pcvDate?: string | null;
    payeeName?: string | null;
    referenceType?: string | null;
    referenceNo?: string | null;
  } | null;
}

const GET_POSTED_ASSET_PETTY_CASH = gql`
  query PostedAssetPettyCashLines($asset: UUID) {
    postedAssetPettyCashLines(asset: $asset) {
      id
      amount
      remarks
      transType { description }
      pettyCash {
        pcvNo
        pcvDate
        payeeName
        referenceType
        referenceNo
      }
    }
  }
`;

const money = (value?: number | string | null) =>
  `₱${Number(value ?? 0).toLocaleString("en-PH", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;

const columns: ColumnsType<PettyCashLine> = [
  { title: "Voucher No.", key: "pcvNo", render: (_, line) => line.pettyCash?.pcvNo ?? "—" },
  { title: "Date", key: "pcvDate", render: (_, line) => line.pettyCash?.pcvDate ? moment(line.pettyCash.pcvDate).format("MMM D, YYYY") : "—" },
  { title: "Payee", key: "payeeName", render: (_, line) => line.pettyCash?.payeeName ?? "—" },
  { title: "Transaction Type", key: "transType", render: (_, line) => line.transType?.description ?? "—" },
  { title: "Reference", key: "reference", render: (_, line) => [line.pettyCash?.referenceType, line.pettyCash?.referenceNo].filter(Boolean).join(" · ") || "—" },
  { title: "Remarks", dataIndex: "remarks", key: "remarks" },
  { title: "Amount", key: "amount", align: "right", render: (_, line) => money(line.amount) },
];

export default function PostedAssetPettyCash({ assetId, filter }: { assetId?: string; filter: string }) {
  const { data, loading, error } = useQuery<{ postedAssetPettyCashLines?: PettyCashLine[] }>(
    GET_POSTED_ASSET_PETTY_CASH,
    { variables: { asset: assetId }, skip: !assetId, fetchPolicy: "network-only" }
  );

  const lines = useMemo(() => {
    const term = filter.trim().toLowerCase();
    return (data?.postedAssetPettyCashLines ?? []).filter((line) =>
      !term || [line.pettyCash?.pcvNo, line.pettyCash?.payeeName,
        line.pettyCash?.referenceType, line.pettyCash?.referenceNo,
        line.transType?.description, line.remarks]
        .some((value) => value?.toLowerCase().includes(term))
    );
  }, [data, filter]);

  return (
    <ProCard title="Posted Petty Cash Entries Repairs and Maintenance" bordered headerBordered style={{ marginTop: 16 }}>
      {error && <Alert type="error" showIcon message="Unable to load posted petty cash lines" />}
      <Table<PettyCashLine>
        rowKey="id"
        size="small"
        loading={loading}
        columns={columns}
        dataSource={lines}
        pagination={{ pageSize: 10, showSizeChanger: false }}
        scroll={{ x: 1100 }}
      />
    </ProCard>
  );
}
