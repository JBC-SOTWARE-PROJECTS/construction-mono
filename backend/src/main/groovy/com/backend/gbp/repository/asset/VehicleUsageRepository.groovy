package com.backend.gbp.repository.asset

import com.backend.gbp.domain.assets.VehicleUsageEmployee
import com.backend.gbp.domain.assets.VehicleUsageMonitoring
import com.backend.gbp.domain.payroll.AccumulatedLogs
import org.springframework.data.jpa.repository.JpaRepository
import org.springframework.data.jpa.repository.Query
import org.springframework.data.repository.query.Param

interface VehicleUsageRepository extends JpaRepository<VehicleUsageMonitoring, UUID> {

    Optional<VehicleUsageMonitoring> findByIdAndCompany(UUID id, UUID company)

    @Query(value = '''
        SELECT COALESCE(SUM(usage.calculated_rental_fee), 0)
        FROM asset.vehicle_usage_monitoring usage
        WHERE usage.asset = :asset
          AND usage.company = :company
          AND COALESCE(usage.deleted, false) = false
    ''', nativeQuery = true)
    BigDecimal sumCalculatedRentalFeeByAssetAndCompany(
            @Param("asset") UUID asset,
            @Param("company") UUID company
    )

    @Query('''
        SELECT usage
        FROM VehicleUsageMonitoring usage
        WHERE usage.asset.id = :asset
          AND usage.company = :company
        ORDER BY usage.startDatetime DESC
    ''')
    List<VehicleUsageMonitoring> findByAssetAndCompany(
            @Param("asset") UUID asset,
            @Param("company") UUID company
    )

    @Query('''
        SELECT usage
        FROM VehicleUsageMonitoring usage
        WHERE usage.project.id = :project
          AND usage.company = :company
        ORDER BY usage.startDatetime DESC
    ''')
    List<VehicleUsageMonitoring> findByProjectAndCompany(
            @Param("project") UUID project,
            @Param("company") UUID company
    )

}
