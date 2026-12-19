import React, { useState } from "react";
import {
  ProCard,
  ProFormGroup,
} from "@ant-design/pro-components";
import { Input, Button, message} from "antd";
import { PlusCircleOutlined } from "@ant-design/icons";
import { useDialog } from "@/hooks";
import { useRouter } from "next/router";
import {AssetRepairMaintenance,} from "@/graphql/gql/graphql";
import AssetRepairMaintenanceTable from "@/components/inventory/assets/masterfile/assetRepairMaintenance";
import useGetAssetRepairMaintenance from "@/hooks/asset/useGetAssetRepairMaintenance";
import UpsertRepairMaintenanceModal from "@/components/inventory/assets/dialogs/upsertAssetRepairMaintenance";
import ViewRepairMaintenance from "@/components/inventory/assets/dialogs/viewRepairMaintenance";
import CustomButton from "@/components/common/CustomButton";
import PostedAssetDeliveries from "@/components/inventory/assets/displays/PostedAssetDeliveries";

type Props = {};
const { Search } = Input;

export interface IPMState {
  filter: string;
  page: number;
  size: number;
}

const initialState: IPMState = {
  filter: "",
  page: 0,
  size: 10,
};

export default function AssetRepairMaintenanceComponent({}: Props) {
  const modalUpsert = useDialog(UpsertRepairMaintenanceModal);
  const modalViewRM = useDialog(ViewRepairMaintenance);
  const router = useRouter();
  const assetId = typeof router.query.id === "string" ? router.query.id : undefined;
  const [state, setState] = useState(initialState);

  const [data, loading, refetch] = useGetAssetRepairMaintenance({
    variables: {
      ...state,
      asset: assetId,
    },
    fetchPolicy: "network-only",
    skip: !assetId,
  });

  const onUpsertRecord = (record?: any) => {
    modalUpsert({ record: record }, (result: any) => {
      if (result) {
        refetch();
        if (record?.id) {
          message.success("Item successfully added");
        } else {
          message.success("Item successfully updated");
        }
      }
    });
  };

  const viewRepairMaintenance = (record?: any) => {
    modalViewRM({ record: record });
  };

  return (
    <>
      <ProCard
        title={`Manual Entries Repairs and Maintenance`}
        headStyle={{
          flexWrap: "wrap",
        }}
        bordered
        headerBordered
        extra={
          <ProFormGroup>
            <Search
              size="middle"
              placeholder="Search here.."
              onSearch={(e) => setState((prev) => ({ ...prev, filter: e, page: 0 }))}
              className="w-full"
            />
            <CustomButton
              type="primary"
              icon={<PlusCircleOutlined />}
              onClick={() => onUpsertRecord()}
              allowedPermissions={["manage_repairs_and_maintenance"]}
            >
              Create New
            </CustomButton>
          </ProFormGroup>
        }
      >
        <AssetRepairMaintenanceTable
          dataSource={data?.content as AssetRepairMaintenance[]}
          loading={loading as boolean}
          totalElements={data?.totalElements as number}
          handleOpen={(record) => onUpsertRecord(record)}
          handleView={(record) => viewRepairMaintenance(record)}
          handleSupplier={(record) => {}}
          changePage={(page) => {
            setState((prev) => ({ ...prev, page: page }));
          }}
        />
      </ProCard>
      <PostedAssetDeliveries assetId={assetId} filter={state.filter} />
    </>
  );
}
