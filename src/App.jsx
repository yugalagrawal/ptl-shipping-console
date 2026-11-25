import { Routes, Route, Navigate } from 'react-router-dom'
import ProtectedLayout from './components/ProtectedLayout.jsx'
import Login from './pages/Login.jsx'
import Dashboard from './pages/Dashboard.jsx'
import Onboarding from './pages/client/Onboarding.jsx'
import NewClient from './pages/client/NewClient.jsx'
import ClientApprovals from './pages/client/ClientApprovals.jsx'
import ActiveClients from './pages/client/ActiveClients.jsx'
import ClientDetail from './pages/client/ClientDetail.jsx'
import ClientPricingConfiguration from './pages/client/ClientPricingConfiguration.jsx'
import ClientConfiguration from './pages/client/ClientConfiguration.jsx'
import ClientEditRequest from './pages/client/ClientEditRequest.jsx'
import ClientEmailLogs from './pages/client/ClientEmailLogs.jsx'
import ClientProspects from './pages/client/ClientProspects.jsx'
import PartnerOnboarding from './pages/partner/PartnerOnboarding.jsx'
import NewPartner from './pages/partner/NewPartner.jsx'
import PartnerApprovals from './pages/partner/PartnerApprovals.jsx'
import MyPartners from './pages/partner/MyPartners.jsx'
import PartnerDetail from './pages/partner/PartnerDetail.jsx'
import PartnerConfiguration from './pages/partner/PartnerConfiguration.jsx'
import PartnerProspects from './pages/partner/PartnerProspects.jsx'
import PartnerEmailLogs from './pages/partner/PartnerEmailLogs.jsx'
import CreatePickup from './pages/order/CreatePickup.jsx'
import QuickOnboarding from './pages/order/QuickOnboarding.jsx'
import ClientHome from './pages/client-portal/ClientHome.jsx'
import PartnerHome from './pages/client-portal/PartnerHome.jsx'
import MyOrders from './pages/order/MyOrders.jsx'
import PRS from './pages/order/PRS.jsx'
import DeliveryDashboard from './pages/delivery/DeliveryDashboard.jsx'
import CreateDeliveryRequest from './pages/delivery/CreateDeliveryRequest.jsx'
import DRS from './pages/delivery/DRS.jsx'
import POD from './pages/delivery/POD.jsx'
import CreateDocket from './pages/docket/CreateDocket.jsx'
import EwayBill from './pages/docket/EwayBill.jsx'
import DocketSeries from './pages/docket/DocketSeries.jsx'
import PackageSeries from './pages/docket/PackageSeries.jsx'
import DocketDashboard from './pages/docket/DocketDashboard.jsx'
import GeographyMaster from './pages/master/GeographyMaster.jsx'
import LogisticsMaster from './pages/master/LogisticsMaster.jsx'
import MappingLadder from './pages/master/MappingLadder.jsx'
import BoxMaster from './pages/master/BoxMaster.jsx'
import ConsignorConsigneeMaster from './pages/master/ConsignorConsigneeMaster.jsx'
import RoutingSimulator from './pages/trip/RoutingSimulator.jsx'
import Tracking from './pages/trip/Tracking.jsx'
import PastTrips from './pages/trip/PastTrips.jsx'
import TripAnalytics from './pages/trip/Analytics.jsx'
import TripOps from './pages/trip/TripOps.jsx'
import FleetRoster from './pages/supply-fleet/FleetRoster.jsx'
import TruckAssignment from './pages/supply-fleet/TruckAssignment.jsx'
import WarehouseHubOps from './pages/WarehouseHubOps.jsx'
import HubCostLedger from './pages/warehouse/HubCostLedger.jsx'
import RouteCostSimulator from './pages/network/RouteCostSimulator.jsx'
import FreightCalculator from './pages/network/FreightCalculator.jsx'
import CostingConcept from './pages/costing/CostingConcept.jsx'
import CostingMethod2 from './pages/costing/CostingMethod2.jsx'
import CostingMethod3 from './pages/costing/CostingMethod3.jsx'
import HubCostMethod from './pages/costing/HubCostMethod.jsx'
import NetCost from './pages/costing/NetCost.jsx'
import CostOverview from './pages/costing/CostOverview.jsx'
import CostForecast from './pages/costing/CostForecast.jsx'
import FinanceDashboard from './pages/costing/FinanceDashboard.jsx'
import DispatchOverview from './pages/trip/dispatch/Overview.jsx'
import DispatchRoutes from './pages/trip/dispatch/Routes.jsx'
import DispatchVehicles from './pages/trip/dispatch/Vehicles.jsx'
import DispatchManifests from './pages/trip/dispatch/Manifests.jsx'
import DispatchThc from './pages/trip/dispatch/Thc.jsx'
import Mis from './pages/finance/Mis.jsx'
import Invoicing from './pages/finance/Invoicing.jsx'
import Collections from './pages/finance/Collections.jsx'
import FinanceAnalytics from './pages/finance/Analytics.jsx'
import LogicEngine from './pages/LogicEngine.jsx'
import AccessManagement from './pages/admin/AccessManagement.jsx'
import UserRelations from './pages/admin/UserRelations.jsx'
import UserHierarchy from './pages/admin/UserHierarchy.jsx'
import MyProfile from './pages/admin/MyProfile.jsx'
import SystemInfo from './pages/SystemInfo.jsx'

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route element={<ProtectedLayout />}>
        <Route path="/" element={<Dashboard />} />
        <Route path="/client-module/onboarding" element={<Onboarding />} />
        <Route path="/client-module/onboarding/new" element={<NewClient />} />
        <Route path="/client-module/approvals" element={<ClientApprovals />} />
        <Route path="/client-module/active-clients" element={<ActiveClients />} />
        <Route path="/client-module/active-clients/:clientId" element={<ClientDetail />} />
        <Route path="/client-module/pricing-configuration" element={<ClientPricingConfiguration />} />
        <Route path="/client-module/client-configuration" element={<ClientConfiguration />} />
        <Route path="/client-module/client-configuration/edit-request" element={<ClientEditRequest />} />
        <Route path="/client-module/email-logs" element={<ClientEmailLogs />} />
        <Route path="/client-module/prospects" element={<ClientProspects />} />
        <Route path="/partner-module/onboarding" element={<PartnerOnboarding />} />
        <Route path="/partner-module/onboarding/new" element={<NewPartner />} />
        <Route path="/partner-module/approvals" element={<PartnerApprovals />} />
        <Route path="/partner-module/my-partners" element={<MyPartners />} />
        <Route path="/partner-module/my-partners/:partnerId" element={<PartnerDetail />} />
        <Route path="/partner-module/configuration" element={<PartnerConfiguration />} />
        <Route path="/partner-module/prospects" element={<PartnerProspects />} />
        <Route path="/partner-module/email-logs" element={<PartnerEmailLogs />} />
        <Route path="/portal" element={<ClientHome />} />
        <Route path="/partner-portal" element={<PartnerHome />} />
        <Route path="/order-module/create-order" element={<CreatePickup />} />
        <Route path="/order-module/quick-onboarding" element={<QuickOnboarding />} />
        <Route path="/order-module/my-orders" element={<MyOrders />} />
        <Route path="/order-module/prs" element={<PRS />} />
        <Route path="/delivery-module/dashboard" element={<DeliveryDashboard />} />
        <Route path="/delivery-module/create-request" element={<CreateDeliveryRequest />} />
        <Route path="/delivery-module/drs" element={<DRS />} />
        <Route path="/delivery-module/pod" element={<POD />} />
        <Route path="/docket-module/create-docket" element={<CreateDocket />} />
        <Route path="/docket-module/eway-bill" element={<EwayBill />} />
        <Route path="/docket-module/docket-series" element={<DocketSeries />} />
        <Route path="/docket-module/package-series" element={<PackageSeries />} />
        <Route path="/docket-module/dashboard" element={<DocketDashboard />} />
        <Route path="/master-module/geography-master" element={<GeographyMaster />} />
        <Route path="/master-module/logistics-master" element={<LogisticsMaster />} />
        <Route path="/master-module/mapping-ladder" element={<MappingLadder />} />
        <Route path="/master-module/box-master" element={<BoxMaster />} />
        <Route path="/master-module/consignor-consignee-master" element={<ConsignorConsigneeMaster />} />
        <Route path="/trip-management/routing-simulator" element={<RoutingSimulator />} />
        <Route path="/trip-management/tracking" element={<Tracking />} />
        <Route path="/trip-management/past-trips" element={<PastTrips />} />
        <Route path="/trip-management/analytics" element={<TripAnalytics />} />
        <Route path="/trip-management/dispatch/overview" element={<DispatchOverview />} />
        <Route path="/trip-management/dispatch/routes" element={<DispatchRoutes />} />
        <Route path="/trip-management/dispatch/vehicles" element={<DispatchVehicles />} />
        <Route path="/trip-management/dispatch/manifests" element={<DispatchManifests />} />
        <Route path="/trip-management/dispatch/thc" element={<DispatchThc />} />
        <Route path="/trip-management/trip-ops/overview" element={<TripOps screen="overview" />} />
        <Route path="/trip-management/trip-ops/route-pricing" element={<TripOps screen="route-pricing" />} />
        <Route path="/trip-management/trip-ops/vehicle-assign" element={<TripOps screen="vehicle-assign" />} />
        <Route path="/trip-management/trip-ops/manifest" element={<TripOps screen="manifest" />} />
        <Route path="/trip-management/trip-ops/cewb" element={<TripOps screen="cewb" />} />
        <Route path="/trip-management/trip-ops/scan-descan" element={<TripOps screen="scan-descan" />} />
        <Route path="/trip-management/trip-ops/final-arrival" element={<TripOps screen="final-arrival" />} />
        <Route path="/supply-fleet-module/fleet-roster" element={<FleetRoster />} />
        <Route path="/supply-fleet-module/truck-assignment" element={<TruckAssignment />} />
        <Route path="/warehouse-module/ops" element={<WarehouseHubOps />} />
        <Route path="/warehouse-module/hub-cost-ledger" element={<HubCostLedger />} />
        <Route path="/warehouse-hub-ops" element={<Navigate to="/warehouse-module/ops" replace />} />
        <Route path="/network-simulator/route-cost" element={<RouteCostSimulator />} />
        <Route path="/network-simulator/freight-calculator" element={<FreightCalculator />} />
        <Route path="/finance-management/mis" element={<Mis />} />
        <Route path="/finance-management/invoicing" element={<Invoicing />} />
        <Route path="/finance-management/collections" element={<Collections />} />
        <Route path="/finance-management/analytics" element={<FinanceAnalytics />} />
        <Route path="/costing-module/concept" element={<CostingConcept />} />
        <Route path="/costing-module/method-2" element={<CostingMethod2 />} />
        <Route path="/costing-module/method-3" element={<CostingMethod3 />} />
        <Route path="/costing-module/hub-cost" element={<HubCostMethod />} />
        <Route path="/costing-module/net-cost" element={<NetCost />} />
        <Route path="/costing-module/overview" element={<CostOverview />} />
        <Route path="/costing-module/forecast" element={<CostForecast />} />
        <Route path="/costing-module/finance-dashboard" element={<FinanceDashboard />} />
        <Route path="/logic-engine" element={<LogicEngine />} />
        <Route path="/user-module/access-management" element={<AccessManagement />} />
        <Route path="/user-module/user-relations" element={<UserRelations />} />
        <Route path="/user-module/user-hierarchy" element={<UserHierarchy />} />
        <Route path="/user-module/my-profile" element={<MyProfile />} />
        <Route path="/system-info" element={<SystemInfo />} />
      </Route>
    </Routes>
  )
}
