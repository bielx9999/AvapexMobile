import { readDate, readRecord, readStringList } from '../../../core/firebase/firestoreConverters';
import type {
  AppUser,
  AddressSnapshot,
  Checklist,
  Delivery,
  DeliveryReceipt,
  DeliveryProofRequirements,
  DriverEquipment,
  Equipment,
  EquipmentAssignment,
  EquipmentInspection,
  EquipmentMovement,
  EquipmentOccurrence,
  FuelingRecord,
  GeoLocation,
  Locality,
  LightVehicleMaintenance,
  LightVehicleWeeklyChecklist,
  OperationalSettings,
  RouteEvent,
  RouteTemplate,
  RouteTemplatePoint,
  RouteVersion,
  RouteVersionDefinition,
  SecurityInspection,
  StorageLocation,
  Trip,
  TripRouteSnapshot,
  Vehicle,
} from '../domain/models';

export function mapLightVehicleWeeklyChecklist(id: string, data: Record<string, unknown>): LightVehicleWeeklyChecklist {
  const rawItems = readRecord(data.items);
  const items = Object.fromEntries(Object.entries(rawItems).filter(([, value]) => value === 'ok' || value === 'attention' || value === 'not_ok' || value === 'na')) as LightVehicleWeeklyChecklist['items'];
  return {
    id: readString(data.id, id),
    vehicleId: readString(data.vehicleId),
    vehiclePlate: readString(data.vehiclePlate),
    vehicleFleet: readString(data.vehicleFleet),
    responsibleId: readString(data.responsibleId),
    responsibleName: readString(data.responsibleName),
    weekStart: readString(data.weekStart),
    checkedAt: readDate(data.checkedAt),
    kmAtual: readNumber(data.kmAtual),
    status: data.status === 'approved' || data.status === 'attention' ? data.status : 'pending',
    items,
    observations: readString(data.observations),
    photoUrls: readStringList(data.photoUrls),
    nonconformities: Object.fromEntries(Object.entries(readRecord(data.nonconformities)).map(([key, value]) => { const detail = readRecord(value); return [key, { label: readString(detail.label), description: readString(detail.description), photoUrl: readString(detail.photoUrl) }]; })),
    createdAt: readDate(data.createdAt),
  };
}

export function mapLightVehicleMaintenance(id: string, data: Record<string, unknown>): LightVehicleMaintenance {
  return {
    id: readString(data.id, id),
    vehicleId: readString(data.vehicleId),
    vehiclePlate: readString(data.vehiclePlate),
    vehicleFleet: readString(data.vehicleFleet),
    currentKm: readNumber(data.currentKm),
    nextRevisionKm: readNumber(data.nextRevisionKm),
    notes: readString(data.notes),
    updatedAt: readDate(data.updatedAt),
  };
}

export function mapSecurityInspection(id: string, data: Record<string, unknown>): SecurityInspection {
  const signaturePoints = Array.isArray(data.signaturePoints) ? data.signaturePoints.filter((point): point is Record<string, unknown> => Boolean(point && typeof point === 'object')).map((point) => ({ x: readNumber(point.x), y: readNumber(point.y) })) : [];
  return {
    id: readString(data.id, id),
    inspectorId: readString(data.inspectorId),
    inspectorName: readString(data.inspectorName),
    driverId: readString(data.driverId),
    driverName: readString(data.driverName),
    vehicleId: readString(data.vehicleId),
    vehiclePlate: readString(data.vehiclePlate),
    vehicleFleet: readString(data.vehicleFleet),
    inspectionLocation: readString(data.inspectionLocation),
    items: readRecord(data.items),
    positivePoints: readString(data.positivePoints),
    improvementPoints: readString(data.improvementPoints),
    score: readNumber(data.score),
    signaturePoints,
    photoUrls: readStringList(data.photoUrls),
    location: data.location ? readRecord(data.location) : undefined,
    createdAt: readDate(data.createdAt),
  };
}

export function mapLocality(id: string, data: Record<string, unknown>): Locality {
  return {
    id: readString(data.id, id),
    reference: readString(data.reference),
    normalizedReference: readString(data.normalizedReference),
    city: readString(data.city),
    normalizedCity: readString(data.normalizedCity),
    uf: readString(data.uf),
    address: readString(data.address),
    normalizedAddress: readString(data.normalizedAddress),
    latitude: readNullableNumber(data.latitude),
    longitude: readNullableNumber(data.longitude),
    originalCoordinates: readString(data.originalCoordinates),
    status: data.status === 'inactive' ? 'inactive' : 'active',
    needsReview: readBoolean(data.needsReview),
    source: data.source === 'import' ? 'import' : 'manual',
    sourceRow: readNullableNumber(data.sourceRow),
    fingerprint: readString(data.fingerprint),
    createdAt: readDate(data.createdAt),
    createdBy: readString(data.createdBy),
    updatedAt: readDate(data.updatedAt),
    updatedBy: readString(data.updatedBy),
  };
}

export function mapRouteTemplate(id: string, data: Record<string, unknown>): RouteTemplate {
  return {
    id: readString(data.id, id),
    name: readString(data.name),
    normalizedName: readString(data.normalizedName),
    description: readString(data.description),
    notes: readString(data.notes),
    status: data.status === 'inactive' ? 'inactive' : 'active',
    currentVersionId: readString(data.currentVersionId),
    currentVersion: mapRouteVersionDefinition(data.currentVersion),
    usedCount: readNumber(data.usedCount),
    createdAt: readDate(data.createdAt),
    createdBy: readString(data.createdBy),
    updatedAt: readDate(data.updatedAt),
    updatedBy: readString(data.updatedBy),
  };
}

export function mapRouteVersion(id: string, data: Record<string, unknown>): RouteVersion {
  return {
    id: readString(data.id, id),
    routeTemplateId: readString(data.routeTemplateId),
    ...mapRouteVersionDefinition(data),
    createdAt: readDate(data.createdAt),
    createdBy: readString(data.createdBy),
  };
}

export function mapUser(id: string, data: Record<string, unknown>): AppUser {
  const cnh = readRecord(data.cnh);
  return {
    uid: typeof data.uid === 'string' ? data.uid : id,
    name: typeof data.name === 'string' ? data.name : '',
    email: typeof data.email === 'string' ? data.email : '',
    cpf: typeof data.cpf === 'string' ? data.cpf : undefined,
    phone: typeof data.phone === 'string' ? data.phone : '',
    role: data.role === 'admin' ? 'admin' : 'driver',
    status: data.status === 'inactive' ? 'inactive' : 'active',
    photoUrl: typeof data.photoUrl === 'string' ? data.photoUrl : undefined,
    cnh:
      Object.keys(cnh).length > 0
        ? {
            number: typeof cnh.number === 'string' ? cnh.number : undefined,
            category: typeof cnh.category === 'string' ? cnh.category : undefined,
            expirationDate: readDate(cnh.expirationDate),
          }
        : undefined,
    createdAt: readDate(data.createdAt),
  };
}

export function mapVehicle(id: string, data: Record<string, unknown>): Vehicle {
  const type = typeof data.type === 'string' ? data.type : 'truck';
  return {
    id: typeof data.id === 'string' ? data.id : id,
    plate: typeof data.plate === 'string' ? data.plate : id,
    model: typeof data.model === 'string' ? data.model : '',
    fleetNumber:
      typeof data.fleetNumber === 'string'
        ? data.fleetNumber
        : typeof data.frota === 'string'
          ? data.frota
          : '',
    year: typeof data.year === 'number' ? data.year : null,
    type:
      type === 'mechanical_horse_trucado' || type === 'mechanical_horse_toco' || type === 'truck' || type === 'light_vehicle'
        ? type
        : 'truck',
    currentDriverId: readString(data.currentDriverId) || undefined,
    currentDriverName: readString(data.currentDriverName) || undefined,
    currentKm: typeof data.currentKm === 'number' ? data.currentKm : 0,
    status: data.status === 'inactive' || data.status === 'maintenance' ? 'inactive' : 'active',
    lastChecklistId: typeof data.lastChecklistId === 'string' ? data.lastChecklistId : undefined,
  };
}

export function mapTrip(id: string, data: Record<string, unknown>): Trip {
  const programmingStatus =
    data.programmingStatus === 'in_transit' ||
    data.programmingStatus === 'unloading' ||
    data.programmingStatus === 'unloading_in_transit' ||
    data.programmingStatus === 'awaiting_invoice' ||
    data.programmingStatus === 'released'
      ? data.programmingStatus === 'unloading_in_transit'
        ? 'unloading'
        : data.programmingStatus
      : 'loading';
  const programmedVehicleType =
    typeof data.programmedVehicleType === 'string' ? data.programmedVehicleType : undefined;
  const operationalStatus =
    data.operationalStatus === 'transit_to_loading' ||
    data.operationalStatus === 'transit_to_unloading' ||
    data.operationalStatus === 'waiting_loading' ||
    data.operationalStatus === 'loading' ||
    data.operationalStatus === 'waiting_unloading' ||
    data.operationalStatus === 'unloading' ||
    data.operationalStatus === 'released_unloading' ||
    data.operationalStatus === 'released_loading'
      ? data.operationalStatus
      : defaultOperationalStatus(programmingStatus as Trip['programmingStatus']);
  const operationType =
    data.operationType === 'loading' || data.operationType === 'unloading'
      ? data.operationType
      : operationalStatus === 'transit_to_unloading' ||
          operationalStatus === 'waiting_unloading' ||
          operationalStatus === 'unloading' ||
          operationalStatus === 'released_unloading' ||
          programmingStatus === 'unloading'
        ? 'unloading'
        : 'loading';
  const rejection = readRecord(data.driverRejection);
  const cteDocuments = Array.isArray(data.cteDocuments)
    ? data.cteDocuments
        .map((value) => readRecord(value))
        .map((document) => ({
          id: typeof document.id === 'string' ? document.id : '',
          number: typeof document.number === 'string' ? document.number : '',
          series: typeof document.series === 'string' ? document.series : '',
          branch: typeof document.branch === 'string' ? document.branch : '',
          issuedAt: readDate(document.issuedAt),
          sender: typeof document.sender === 'string' ? document.sender : '',
          storagePath: typeof document.storagePath === 'string' ? document.storagePath : '',
          fileName: typeof document.fileName === 'string' ? document.fileName : '',
          contentType: typeof document.contentType === 'string' ? document.contentType : '',
          sizeBytes: typeof document.sizeBytes === 'number' ? document.sizeBytes : 0,
          uploadedAt: readDate(document.uploadedAt),
          uploadedBy: typeof document.uploadedBy === 'string' ? document.uploadedBy : '',
        }))
        .filter((document) => document.number.length > 0)
    : typeof data.cteNumber === 'string' && data.cteNumber.length > 0
      ? [{
          id: '',
          number: data.cteNumber,
          series: '',
          branch: '',
          issuedAt: null,
          sender: '',
          storagePath: '',
          fileName: '',
          contentType: '',
          sizeBytes: 0,
          uploadedAt: null,
          uploadedBy: '',
        }]
      : [];
  const routeStops = Array.isArray(data.routeStops)
    ? data.routeStops
        .map((value) => readRecord(value))
        .map((stop) => ({
          name: typeof stop.name === 'string' ? stop.name : '',
          address: typeof stop.address === 'string' ? stop.address : '',
          latitude: typeof stop.latitude === 'number' ? stop.latitude : undefined,
          longitude: typeof stop.longitude === 'number' ? stop.longitude : undefined,
          locationId: typeof stop.locationId === 'string' ? stop.locationId : undefined,
          order: typeof stop.order === 'number' ? stop.order : undefined,
        }))
        .filter((stop) => stop.address.length > 0)
    : [];

  return {
    id: typeof data.id === 'string' ? data.id : id,
    driverId: typeof data.driverId === 'string' ? data.driverId : '',
    vehicleId: typeof data.vehicleId === 'string' ? data.vehicleId : '',
    origin: typeof data.origin === 'string' ? data.origin : '',
    destination: typeof data.destination === 'string' ? data.destination : '',
    status:
      data.status === 'in_progress' || data.status === 'completed' || data.status === 'cancelled'
        ? data.status
        : 'pending',
    scheduledAt: readDate(data.scheduledAt),
    startedAt: readDate(data.startedAt),
    completedAt: readDate(data.completedAt),
    deliveryDocs: readStringList(data.deliveryDocs),
    driverName: typeof data.driverName === 'string' ? data.driverName : undefined,
    vehiclePlate: typeof data.vehiclePlate === 'string' ? data.vehiclePlate : undefined,
    vehicleModel: typeof data.vehicleModel === 'string' ? data.vehicleModel : undefined,
    programmingStatus: programmingStatus as Trip['programmingStatus'],
    operationalStatus,
    returnTrip: typeof data.returnTrip === 'boolean' ? data.returnTrip : false,
    customerRequestNumber:
      typeof data.customerRequestNumber === 'string' ? data.customerRequestNumber : undefined,
    programmedVehicleType: programmedVehicleType as Trip['programmedVehicleType'],
    operationType,
    expectedArrivalAt: readDate(data.expectedArrivalAt),
    additionalInfo: typeof data.additionalInfo === 'string' ? data.additionalInfo : undefined,
    cargoDescription: typeof data.cargoDescription === 'string' ? data.cargoDescription : undefined,
    returnGeneratedTripId:
      typeof data.returnGeneratedTripId === 'string' ? data.returnGeneratedTripId : undefined,
    returnSourceTripId: typeof data.returnSourceTripId === 'string' ? data.returnSourceTripId : undefined,
    unloadingGeneratedTripId:
      typeof data.unloadingGeneratedTripId === 'string' ? data.unloadingGeneratedTripId : undefined,
    unloadingSourceTripId:
      typeof data.unloadingSourceTripId === 'string' ? data.unloadingSourceTripId : undefined,
    gpsLocation: data.gpsLocation ? readRecord(data.gpsLocation) : undefined,
    lastGpsUpdateAt: readDate(data.lastGpsUpdateAt),
    statusUpdatedAt: readDate(data.statusUpdatedAt),
    driverResponse:
      data.driverResponse === 'accepted' || data.driverResponse === 'rejected'
        ? data.driverResponse
        : 'pending',
    driverRespondedAt: readDate(data.driverRespondedAt),
    driverResponseDriverId:
      typeof data.driverResponseDriverId === 'string' ? data.driverResponseDriverId : '',
    driverRejection:
      typeof rejection.reasonCode === 'string' && rejection.reasonCode.length > 0
        ? {
            reasonCode: rejection.reasonCode,
            reasonLabel: typeof rejection.reasonLabel === 'string' ? rejection.reasonLabel : '',
            notes: typeof rejection.notes === 'string' ? rejection.notes : '',
          }
        : null,
    assignedAt: readDate(data.assignedAt),
    clientId: typeof data.clientId === 'string' ? data.clientId : '',
    clientName: typeof data.clientName === 'string' ? data.clientName : '',
    fleetNumber: typeof data.fleetNumber === 'string' ? data.fleetNumber : '',
    cteDocuments,
    routeId: typeof data.routeId === 'string' ? data.routeId : '',
    routeName: typeof data.routeName === 'string' ? data.routeName : '',
    originLocationId: typeof data.originLocationId === 'string' ? data.originLocationId : '',
    destinationLocationId:
      typeof data.destinationLocationId === 'string' ? data.destinationLocationId : '',
    originLocation: data.originLocation ? mapAddress(data.originLocation) : undefined,
    destinationLocation: data.destinationLocation ? mapAddress(data.destinationLocation) : undefined,
    routeStops,
    routeTemplateId: readString(data.routeTemplateId),
    routeVersionId: readString(data.routeVersionId),
    routeSnapshot: mapTripRouteSnapshot(data.routeSnapshot),
    proofPhotoUrls: readStringList(data.proofPhotoUrls),
    pendingProofPhotoLocalPaths: readStringList(data.pendingProofPhotoLocalPaths),
    proofSubmittedAt: readDate(data.proofSubmittedAt),
    proofSubmittedBy: readString(data.proofSubmittedBy),
  };
}

export function mapDelivery(id: string, data: Record<string, unknown>): Delivery {
  const failure = readRecord(data.failure);
  return {
    id: readString(data.id, id),
    routeId: readString(data.routeId),
    orderNumber: readString(data.orderNumber),
    cteAccessKey: readString(data.cteAccessKey),
    cteNumber: readString(data.cteNumber),
    clientId: readString(data.clientId),
    clientName: readString(data.clientName),
    carrierId: readString(data.carrierId),
    carrierName: readString(data.carrierName),
    regionId: readString(data.regionId),
    regionName: readString(data.regionName),
    driverId: readString(data.driverId),
    driverName: readString(data.driverName),
    vehicleId: readString(data.vehicleId),
    vehiclePlate: readString(data.vehiclePlate),
    sequence: readNumber(data.sequence),
    status: isDeliveryStatus(data.status) ? data.status : 'pending',
    address: mapAddress(data.address),
    scheduledAt: readDate(data.scheduledAt),
    timeWindowStart: readDate(data.timeWindowStart),
    timeWindowEnd: readDate(data.timeWindowEnd),
    estimatedArrivalAt: readDate(data.estimatedArrivalAt),
    arrivedAt: readDate(data.arrivedAt),
    deliveredAt: readDate(data.deliveredAt),
    packageCount: readNumber(data.packageCount),
    weightKg: readNumber(data.weightKg),
    volumeM3: readNumber(data.volumeM3),
    notes: readString(data.notes),
    proofRequirements: mapProofRequirements(data.proofRequirements),
    proofStatus:
      data.proofStatus === 'submitted' || data.proofStatus === 'approved' || data.proofStatus === 'rejected'
        ? data.proofStatus
        : 'pending',
    deliveryProofId: readString(data.deliveryProofId),
    checkInLocation: mapGeoLocation(data.checkInLocation),
    failure:
      Object.keys(failure).length > 0
        ? {
            reasonCode: readString(failure.reasonCode),
            reasonLabel: readString(failure.reasonLabel),
            notes: readString(failure.notes),
            registeredAt: readDate(failure.registeredAt),
          }
        : undefined,
    createdAt: readDate(data.createdAt),
    createdBy: readString(data.createdBy),
    updatedAt: readDate(data.updatedAt),
    updatedBy: readString(data.updatedBy),
  };
}

export function mapRouteEvent(id: string, data: Record<string, unknown>): RouteEvent {
  return {
    id: readString(data.id, id),
    routeId: readString(data.routeId),
    deliveryId: readString(data.deliveryId),
    driverId: readString(data.driverId),
    vehicleId: readString(data.vehicleId),
    type: isRouteEventType(data.type) ? data.type : 'note_added',
    source: data.source === 'driver' || data.source === 'system' ? data.source : 'admin',
    actorId: readString(data.actorId),
    actorName: readString(data.actorName),
    fromStatus: readString(data.fromStatus),
    toStatus: readString(data.toStatus),
    message: readString(data.message),
    metadata: readRecord(data.metadata),
    location: mapGeoLocation(data.location),
    occurredAt: readDate(data.occurredAt),
    createdAt: readDate(data.createdAt),
  };
}

export function mapOperationalSettings(id: string, data: Record<string, unknown>): OperationalSettings {
  const kind = data.kind === 'delivery' || data.kind === 'routes' || data.kind === 'permissions' || data.kind === 'imports'
    ? data.kind
    : id === 'delivery' || id === 'routes' || id === 'permissions'
      ? id
      : 'imports';
  const common = {
    version: readNumber(data.version, 1),
    updatedAt: readDate(data.updatedAt),
    updatedBy: readString(data.updatedBy),
  };

  if (kind === 'delivery') {
    const reasons = Array.isArray(data.failureReasons) ? data.failureReasons : [];
    return {
      id: 'delivery',
      kind,
      ...common,
      checkInRadiusMeters: readNumber(data.checkInRadiusMeters, 150),
      defaultProofRequirements: mapProofRequirements(data.defaultProofRequirements),
      failureReasons: reasons.map((reason) => {
        const value = readRecord(reason);
        return {
          code: readString(value.code),
          label: readString(value.label),
          active: readBoolean(value.active, true),
          requireNotes: readBoolean(value.requireNotes, true),
          requirePhoto: readBoolean(value.requirePhoto),
        };
      }),
      statusTransitions: readTransitions(data.statusTransitions),
    };
  }
  if (kind === 'routes') {
    return {
      id: 'routes',
      kind,
      ...common,
      gpsUpdateIntervalSeconds: readNumber(data.gpsUpdateIntervalSeconds, 60),
      gpsOfflineAfterSeconds: readNumber(data.gpsOfflineAfterSeconds, 180),
      allowDriverReorderStops: readBoolean(data.allowDriverReorderStops),
      allowRouteEditAfterStart: readBoolean(data.allowRouteEditAfterStart),
      statusTransitions: readTransitions(data.statusTransitions),
    };
  }
  if (kind === 'permissions') {
    const rolePermissions = readRecord(data.rolePermissions);
    return {
      id: 'permissions',
      kind,
      ...common,
      rolePermissions: Object.fromEntries(
        Object.entries(rolePermissions).map(([role, permissions]) => [role, readStringList(permissions)]),
      ),
    };
  }
  return {
    id: 'imports',
    kind: 'imports',
    ...common,
    maxRows: readNumber(data.maxRows, 1000),
    requiredColumns: readStringList(data.requiredColumns),
    duplicateKey: readString(data.duplicateKey, 'orderNumber'),
    allowPartialImport: readBoolean(data.allowPartialImport),
  };
}

function defaultOperationalStatus(programmingStatus: Trip['programmingStatus']): Trip['operationalStatus'] {
  if (programmingStatus === 'in_transit') {
    return 'transit_to_loading';
  }
  if (programmingStatus === 'unloading') {
    return 'waiting_unloading';
  }
  if (programmingStatus === 'released') {
    return 'released_unloading';
  }
  if (programmingStatus === 'loading') {
    return 'waiting_loading';
  }
  return undefined;
}

export function mapChecklist(id: string, data: Record<string, unknown>): Checklist {
  const type = typeof data.type === 'string' ? data.type : 'vehicle_daily';
  const adminReviewStatus = typeof data.adminReviewStatus === 'string' ? data.adminReviewStatus : 'pending';
  const driverNotificationStatus = typeof data.driverNotificationStatus === 'string' ? data.driverNotificationStatus : 'not_sent';
  return {
    id: typeof data.id === 'string' ? data.id : id,
    tripId: typeof data.tripId === 'string' ? data.tripId : '',
    driverId: typeof data.driverId === 'string' ? data.driverId : '',
    vehicleId: typeof data.vehicleId === 'string' ? data.vehicleId : '',
    type: type as Checklist['type'],
    kmRegistered: typeof data.kmRegistered === 'number' ? data.kmRegistered : 0,
    items: readRecord(data.items),
    photoUrls: readStringList(data.photoUrls),
    signatureUrl: typeof data.signatureUrl === 'string' ? data.signatureUrl : '',
    createdAt: readDate(data.createdAt),
    category: typeof data.category === 'string' ? data.category : undefined,
    vehiclePlate: typeof data.vehiclePlate === 'string' ? data.vehiclePlate : undefined,
    driverName: typeof data.driverName === 'string' ? data.driverName : undefined,
    location: data.location ? readRecord(data.location) : undefined,
    answers: data.answers ? readRecord(data.answers) : undefined,
    approvalStatus: typeof data.approvalStatus === 'string' ? data.approvalStatus : undefined,
    hasCriticalFailure: typeof data.hasCriticalFailure === 'boolean' ? data.hasCriticalFailure : undefined,
    adminReviewStatus:
      adminReviewStatus === 'approved' || adminReviewStatus === 'reported'
        ? adminReviewStatus
        : 'pending',
    adminReviewMessage: typeof data.adminReviewMessage === 'string' ? data.adminReviewMessage : '',
    driverNotificationStatus:
      driverNotificationStatus === 'queued' || driverNotificationStatus === 'sent'
        ? driverNotificationStatus
        : 'not_sent',
    reviewedAt: readDate(data.reviewedAt),
    reviewedBy: readString(data.reviewedBy),
  };
}

export function mapDeliveryReceipt(id: string, data: Record<string, unknown>): DeliveryReceipt {
  const adminStatus = typeof data.adminStatus === 'string' ? data.adminStatus : 'pending';
  const driverNotificationStatus =
    typeof data.driverNotificationStatus === 'string' ? data.driverNotificationStatus : 'not_sent';

  return {
    id: typeof data.id === 'string' ? data.id : id,
    deliveryId: readString(data.deliveryId),
    routeId: readString(data.routeId),
    orderNumber: readString(data.orderNumber),
    clientId: readString(data.clientId),
    clientName: readString(data.clientName),
    driverId: typeof data.driverId === 'string' ? data.driverId : '',
    driverName: typeof data.driverName === 'string' ? data.driverName : '',
    vehicleId: readString(data.vehicleId),
    vehiclePlate: readString(data.vehiclePlate),
    cteAccessKey: typeof data.cteAccessKey === 'string' ? data.cteAccessKey : '',
    cteNumber: typeof data.cteNumber === 'string' ? data.cteNumber : '',
    receiverName: typeof data.receiverName === 'string' ? data.receiverName : '',
    receiverDocument: typeof data.receiverDocument === 'string' ? data.receiverDocument : '',
    location: readRecord(data.location),
    physicalProofPhotoUrls: readStringList(data.physicalProofPhotoUrls),
    declaration: typeof data.declaration === 'string' ? data.declaration : '',
    createdAt: readDate(data.createdAt),
    adminStatus: adminStatus as DeliveryReceipt['adminStatus'],
    failureReason: typeof data.failureReason === 'string' ? data.failureReason : undefined,
    driverNotificationMessage:
      typeof data.driverNotificationMessage === 'string' ? data.driverNotificationMessage : undefined,
    driverNotificationStatus: driverNotificationStatus as DeliveryReceipt['driverNotificationStatus'],
    reviewedAt: readDate(data.reviewedAt),
    reviewedBy: readString(data.reviewedBy),
  };
}

export function mapFuelingRecord(id: string, data: Record<string, unknown>): FuelingRecord {
  return {
    id: typeof data.id === 'string' ? data.id : id,
    driverId: typeof data.driverId === 'string' ? data.driverId : '',
    driverName: typeof data.driverName === 'string' ? data.driverName : '',
    vehicleId: typeof data.vehicleId === 'string' ? data.vehicleId : '',
    vehiclePlate: typeof data.vehiclePlate === 'string' ? data.vehiclePlate : '',
    vehicleModel: typeof data.vehicleModel === 'string' ? data.vehicleModel : '',
    kmRegistered: typeof data.kmRegistered === 'number' ? data.kmRegistered : 0,
    fuelType: data.fuelType === 'arla' ? 'arla' : 'diesel',
    receiptPhotoUrls: readStringList(data.receiptPhotoUrls),
    odometerPhotoUrls: readStringList(data.odometerPhotoUrls),
    notificationStatus:
      typeof data.notificationStatus === 'string' ? data.notificationStatus : 'pending_whatsapp',
    createdAt: readDate(data.createdAt),
  };
}

export function mapDriverEquipment(id: string, data: Record<string, unknown>): DriverEquipment {
  const type = typeof data.type === 'string' ? data.type : 'strap';
  return {
    id: typeof data.id === 'string' ? data.id : id,
    driverId: typeof data.driverId === 'string' ? data.driverId : '',
    type: type as DriverEquipment['type'],
    tagNumber: typeof data.tagNumber === 'string' ? data.tagNumber : '',
    status: typeof data.status === 'string' ? data.status : 'available',
    description: typeof data.description === 'string' ? data.description : undefined,
  };
}

export function mapStorageLocation(id: string, data: Record<string, unknown>): StorageLocation {
  return {
    id: readString(data.id, id),
    name: readString(data.name),
    description: readString(data.description),
    active: readBoolean(data.active, true),
    createdAt: readDate(data.createdAt),
    updatedAt: readDate(data.updatedAt),
  };
}

export function mapEquipment(id: string, data: Record<string, unknown>): Equipment {
  const type = readString(data.type, 'strap');
  const status = readString(data.status, 'in_stock');
  return {
    id: readString(data.id, id),
    code: readString(data.code),
    type: type as Equipment['type'],
    description: readString(data.description),
    brand: readString(data.brand),
    model: readString(data.model),
    capacity: readString(data.capacity),
    length: readString(data.length),
    purchaseDate: readDate(data.purchaseDate),
    status: status as Equipment['status'],
    currentVehicleId: readString(data.currentVehicleId),
    currentVehiclePlate: readString(data.currentVehiclePlate),
    currentDriverId: readString(data.currentDriverId),
    currentDriverName: readString(data.currentDriverName),
    currentStorageId: readString(data.currentStorageId),
    currentStorageName: readString(data.currentStorageName),
    lastInspectionAt: readDate(data.lastInspectionAt),
    createdAt: readDate(data.createdAt),
    updatedAt: readDate(data.updatedAt),
  };
}

export function mapEquipmentAssignment(id: string, data: Record<string, unknown>): EquipmentAssignment {
  return {
    id: readString(data.id, id),
    equipmentId: readString(data.equipmentId),
    equipmentCode: readString(data.equipmentCode),
    equipmentType: readString(data.equipmentType, 'strap') as EquipmentAssignment['equipmentType'],
    vehicleId: readString(data.vehicleId),
    vehiclePlate: readString(data.vehiclePlate),
    responsibleDriverId: readString(data.responsibleDriverId),
    responsibleDriverName: readString(data.responsibleDriverName),
    assignedAt: readDate(data.assignedAt),
    assignedBy: readString(data.assignedBy),
    returnedAt: readDate(data.returnedAt),
    returnedBy: readString(data.returnedBy),
    status: readString(data.status, 'active') as EquipmentAssignment['status'],
    observation: readString(data.observation),
  };
}

export function mapEquipmentMovement(id: string, data: Record<string, unknown>): EquipmentMovement {
  return {
    id: readString(data.id, id),
    equipmentId: readString(data.equipmentId),
    equipmentCode: readString(data.equipmentCode),
    movementType: readString(data.movementType, 'registration') as EquipmentMovement['movementType'],
    sourceVehicleId: readString(data.sourceVehicleId),
    sourceVehiclePlate: readString(data.sourceVehiclePlate),
    destinationVehicleId: readString(data.destinationVehicleId),
    destinationVehiclePlate: readString(data.destinationVehiclePlate),
    sourceStorageId: readString(data.sourceStorageId),
    sourceStorageName: readString(data.sourceStorageName),
    destinationStorageId: readString(data.destinationStorageId),
    destinationStorageName: readString(data.destinationStorageName),
    responsibleUserId: readString(data.responsibleUserId),
    observation: readString(data.observation),
    createdAt: readDate(data.createdAt),
  };
}

export function mapEquipmentInspection(id: string, data: Record<string, unknown>): EquipmentInspection {
  const items = Array.isArray(data.items)
    ? data.items.map((item) => readRecord(item)).map((item) => ({
      equipmentId: readString(item.equipmentId),
      equipmentCode: readString(item.equipmentCode),
      equipmentType: readString(item.equipmentType, 'strap') as EquipmentInspection['items'][number]['equipmentType'],
      expected: readBoolean(item.expected, true),
      result: readString(item.result, 'ok') as EquipmentInspection['items'][number]['result'],
      observation: readString(item.observation),
      photoUrl: readString(item.photoUrl),
      disposition: readString(item.disposition) as EquipmentInspection['items'][number]['disposition'],
      replacementEquipmentId: readString(item.replacementEquipmentId),
      replacementEquipmentCode: readString(item.replacementEquipmentCode),
    }))
    : [];
  return {
    id: readString(data.id, id),
    vehicleId: readString(data.vehicleId),
    vehiclePlate: readString(data.vehiclePlate),
    inspectionType: readString(data.inspectionType, 'admin_monthly') as EquipmentInspection['inspectionType'],
    referenceMonth: Math.max(1, Math.min(12, Math.trunc(readNumber(data.referenceMonth, 1)))),
    referenceYear: Math.trunc(readNumber(data.referenceYear, new Date().getFullYear())),
    performedAt: readDate(data.performedAt),
    performedByUserId: readString(data.performedByUserId),
    responsibleDriverId: readString(data.responsibleDriverId),
    responsibleDriverName: readString(data.responsibleDriverName),
    status: readString(data.status, 'pending') as EquipmentInspection['status'],
    notes: readString(data.notes),
    inspectionLocation: readString(data.inspectionLocation),
    location: data.location ? {
      latitude: readNumber(readRecord(data.location).latitude),
      longitude: readNumber(readRecord(data.location).longitude),
      display: readString(readRecord(data.location).display),
    } : undefined,
    signaturePoints: Array.isArray(data.signaturePoints) ? data.signaturePoints.map((point) => readRecord(point)).map((point) => ({ x: readNumber(point.x), y: readNumber(point.y) })) : [],
    items,
    createdAt: readDate(data.createdAt),
    updatedAt: readDate(data.updatedAt),
  };
}

export function mapEquipmentOccurrence(id: string, data: Record<string, unknown>): EquipmentOccurrence {
  return {
    id: readString(data.id, id),
    equipmentId: readString(data.equipmentId),
    equipmentCode: readString(data.equipmentCode),
    vehicleId: readString(data.vehicleId),
    vehiclePlate: readString(data.vehiclePlate),
    type: readString(data.type, 'other') as EquipmentOccurrence['type'],
    reportedBy: readString(data.reportedBy),
    reportedAt: readDate(data.reportedAt),
    description: readString(data.description),
    status: readString(data.status, 'open') as EquipmentOccurrence['status'],
    resolvedAt: readDate(data.resolvedAt),
    resolvedBy: readString(data.resolvedBy),
    photoUrl: readString(data.photoUrl),
  };
}

function readString(value: unknown, fallback = '') {
  return typeof value === 'string' ? value : fallback;
}

function readNumber(value: unknown, fallback = 0) {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

function readNullableNumber(value: unknown) {
  return typeof value === 'number' && Number.isFinite(value) ? value : null;
}

function readBoolean(value: unknown, fallback = false) {
  return typeof value === 'boolean' ? value : fallback;
}

function mapRouteVersionDefinition(value: unknown): RouteVersionDefinition {
  const data = readRecord(value);
  const points = Array.isArray(data.points)
    ? data.points.map(mapRouteTemplatePoint).filter((point) => point.id && point.address)
    : [];
  const path = Array.isArray(data.path)
    ? data.path
        .map((item) => readRecord(item))
        .map((item) => ({ latitude: readNumber(item.latitude), longitude: readNumber(item.longitude) }))
        .filter((item) => validCoordinate(item.latitude, item.longitude))
    : [];
  return {
    version: Math.max(0, Math.trunc(readNumber(data.version))),
    points,
    locationIds: readStringList(data.locationIds),
    distanceMeters: Math.max(0, readNumber(data.distanceMeters)),
    durationSeconds: Math.max(0, readNumber(data.durationSeconds)),
    encodedPolyline: readString(data.encodedPolyline),
    path,
  };
}

function mapRouteTemplatePoint(value: unknown): RouteTemplatePoint {
  const data = readRecord(value);
  const type = data.type === 'stop' || data.type === 'via' || data.type === 'destination'
    ? data.type
    : 'origin';
  return {
    id: readString(data.id),
    type,
    sequence: Math.max(0, Math.trunc(readNumber(data.sequence))),
    locationId: readString(data.locationId),
    reference: readString(data.reference),
    city: readString(data.city),
    uf: readString(data.uf),
    address: readString(data.address),
    latitude: readNumber(data.latitude),
    longitude: readNumber(data.longitude),
  };
}

function mapTripRouteSnapshot(value: unknown): TripRouteSnapshot | undefined {
  const data = readRecord(value);
  if (!readString(data.routeTemplateId) || !readString(data.routeVersionId)) {
    return undefined;
  }
  return {
    routeTemplateId: readString(data.routeTemplateId),
    routeVersionId: readString(data.routeVersionId),
    name: readString(data.name),
    ...mapRouteVersionDefinition(data),
  };
}

function validCoordinate(latitude: number, longitude: number) {
  return latitude >= -90 && latitude <= 90 && longitude >= -180 && longitude <= 180;
}

function mapAddress(value: unknown): AddressSnapshot {
  const data = readRecord(value);
  return {
    formattedAddress: readString(data.formattedAddress),
    latitude: readNumber(data.latitude),
    longitude: readNumber(data.longitude),
    placeId: readString(data.placeId) || undefined,
    city: readString(data.city) || undefined,
    state: readString(data.state) || undefined,
    postalCode: readString(data.postalCode) || undefined,
  };
}

function mapGeoLocation(value: unknown): GeoLocation | undefined {
  const data = readRecord(value);
  if (typeof data.latitude !== 'number' || typeof data.longitude !== 'number') {
    return undefined;
  }
  return {
    latitude: data.latitude,
    longitude: data.longitude,
    accuracyMeters: typeof data.accuracyMeters === 'number' ? data.accuracyMeters : undefined,
    headingDegrees: typeof data.headingDegrees === 'number' ? data.headingDegrees : undefined,
    speedKph: typeof data.speedKph === 'number' ? data.speedKph : undefined,
    recordedAt: readDate(data.recordedAt),
  };
}

function mapProofRequirements(value: unknown): DeliveryProofRequirements {
  const data = readRecord(value);
  return {
    requirePhoto: readBoolean(data.requirePhoto, true),
    requireReceiverName: readBoolean(data.requireReceiverName, true),
    requireReceiverDocument: readBoolean(data.requireReceiverDocument, true),
    requireSignature: readBoolean(data.requireSignature),
    requireLocation: readBoolean(data.requireLocation, true),
  };
}

function readTransitions<TStatus extends string>(value: unknown) {
  return Object.fromEntries(
    Object.entries(readRecord(value)).map(([status, transitions]) => [status, readStringList(transitions)]),
  ) as Partial<Record<TStatus, TStatus[]>>;
}

function isDeliveryStatus(value: unknown): value is Delivery['status'] {
  return value === 'pending' || value === 'in_route' || value === 'arrived' || value === 'delivered' || value === 'not_delivered' || value === 'cancelled';
}

function isRouteEventType(value: unknown): value is RouteEvent['type'] {
  return value === 'route_created' || value === 'route_assigned' || value === 'route_started' || value === 'route_completed' || value === 'route_cancelled' || value === 'delivery_check_in' || value === 'delivery_completed' || value === 'delivery_failed' || value === 'delivery_cancelled' || value === 'delivery_proof_submitted' || value === 'delivery_proof_approved' || value === 'delivery_proof_rejected' || value === 'status_changed' || value === 'note_added';
}
