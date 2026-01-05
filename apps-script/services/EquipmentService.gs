/**
 * services/EquipmentService.gs
 * Equipment inventory and checkout CRUD service
 */

const EquipmentService = {
  /**
   * Get all equipment
   * @param {Object} filters
   * @returns {Array}
   */
  getAllEquipment: function(filters = {}) {
    const data = batchGetSheetData(SHEETS.EQUIPMENT);
    const equipment = [];

    for (let i = 1; i < data.length; i++) {
      const [equipmentID, name, type, serialNumber, status, location, purchaseDate,
        warrantyExpires, maintenanceSchedule, notes, createdAt] = data[i];

      const item = {
        EquipmentID: equipmentID,
        Name: name,
        Type: type,
        SerialNumber: serialNumber,
        Status: status,
        Location: location,
        PurchaseDate: purchaseDate,
        WarrantyExpires: warrantyExpires,
        MaintenanceSchedule: maintenanceSchedule,
        Notes: notes,
        CreatedAt: createdAt
      };

      equipment.push(item);
    }

    // Apply filters
    let filtered = equipment;

    if (filters.status) {
      filtered = filtered.filter(e => e.Status === filters.status);
    }
    if (filters.type) {
      filtered = filtered.filter(e => e.Type === filters.type);
    }
    if (filters.location) {
      filtered = filtered.filter(e => e.Location === filters.location);
    }

    return filtered;
  },

  /**
   * Get equipment by ID
   * @param {string} equipmentID
   * @returns {Object|null}
   */
  getEquipmentByID: function(equipmentID) {
    const data = batchGetSheetData(SHEETS.EQUIPMENT);

    for (let i = 1; i < data.length; i++) {
      const [id, name, type, serialNumber, status, location, purchaseDate,
        warrantyExpires, maintenanceSchedule, notes, createdAt] = data[i];

      if (id === equipmentID) {
        return {
          EquipmentID: id,
          Name: name,
          Type: type,
          SerialNumber: serialNumber,
          Status: status,
          Location: location,
          PurchaseDate: purchaseDate,
          WarrantyExpires: warrantyExpires,
          MaintenanceSchedule: maintenanceSchedule,
          Notes: notes,
          CreatedAt: createdAt
        };
      }
    }

    return null;
  },

  /**
   * Create equipment
   * @param {Object} equipmentData
   * @returns {Object}
   */
  createEquipment: function(equipmentData) {
    if (!canManageUsers(getCurrentUser().email)) {
      throw new Error('Only admins can add equipment');
    }

    const equipmentID = generateUUID();
    const now = new Date();

    const row = [
      equipmentID,
      equipmentData.Name || 'Untitled Equipment',
      equipmentData.Type || 'Other',
      equipmentData.SerialNumber || '',
      'Available',
      equipmentData.Location || '',
      parseDate(equipmentData.PurchaseDate) || '',
      parseDate(equipmentData.WarrantyExpires) || '',
      equipmentData.MaintenanceSchedule || '',
      equipmentData.Notes || '',
      now
    ];

    appendRows(SHEETS.EQUIPMENT, [row]);
    logAction(AUDIT_ACTIONS.CREATE, 'Equipment', equipmentID, '', '', equipmentData.Name);

    return this.getEquipmentByID(equipmentID);
  },

  /**
   * Update equipment
   * @param {string} equipmentID
   * @param {Object} updates
   * @returns {Object}
   */
  updateEquipment: function(equipmentID, updates) {
    if (!canManageUsers(getCurrentUser().email)) {
      throw new Error('Only admins can update equipment');
    }

    const equipment = this.getEquipmentByID(equipmentID);
    if (!equipment) {
      throw new Error('Equipment not found');
    }

    const updateData = {};

    if (updates.Name !== undefined) updateData.Name = updates.Name;
    if (updates.Type !== undefined) updateData.Type = updates.Type;
    if (updates.SerialNumber !== undefined) updateData.SerialNumber = updates.SerialNumber;
    if (updates.Status !== undefined) updateData.Status = updates.Status;
    if (updates.Location !== undefined) updateData.Location = updates.Location;
    if (updates.PurchaseDate !== undefined) updateData.PurchaseDate = parseDate(updates.PurchaseDate) || '';
    if (updates.WarrantyExpires !== undefined) updateData.WarrantyExpires = parseDate(updates.WarrantyExpires) || '';
    if (updates.MaintenanceSchedule !== undefined) updateData.MaintenanceSchedule = updates.MaintenanceSchedule;
    if (updates.Notes !== undefined) updateData.Notes = updates.Notes;

    // Log changes
    for (const [field, newValue] of Object.entries(updateData)) {
      logAction(AUDIT_ACTIONS.UPDATE, 'Equipment', equipmentID, field, equipment[field], newValue);
    }

    updateRowByID(SHEETS.EQUIPMENT, equipmentID, updateData);

    return this.getEquipmentByID(equipmentID);
  },

  /**
   * Check out equipment
   * @param {string} equipmentID
   * @param {Object} checkoutData
   * @returns {Object}
   */
  checkOut: function(equipmentID, checkoutData) {
    const equipment = this.getEquipmentByID(equipmentID);
    if (!equipment) {
      throw new Error('Equipment not found');
    }

    if (equipment.Status !== 'Available') {
      throw new Error('Equipment is not available for checkout');
    }

    const currentUser = getCurrentUser();
    const checkoutID = generateUUID();
    const now = new Date();

    const row = [
      checkoutID,
      equipmentID,
      checkoutData.UserID || currentUser.userID,
      checkoutData.ProjectID || '',
      checkoutData.SessionID || '',
      now,
      parseDate(checkoutData.ExpectedReturnDate) || '',
      '',
      checkoutData.CheckoutCondition || 'Good',
      '',
      checkoutData.Notes || ''
    ];

    appendRows(SHEETS.CHECKOUTS, [row]);

    // Update equipment status
    this.updateEquipment(equipmentID, { Status: 'Checked Out' });

    logAction(AUDIT_ACTIONS.CREATE, 'Checkout', checkoutID, '', '', `${equipment.Name} checked out`);

    return this.getCheckoutByID(checkoutID);
  },

  /**
   * Return equipment
   * @param {string} checkoutID
   * @param {Object} returnData
   * @returns {boolean}
   */
  returnEquipment: function(checkoutID, returnData) {
    const checkout = this.getCheckoutByID(checkoutID);
    if (!checkout) {
      throw new Error('Checkout record not found');
    }

    if (checkout.ActualReturnDate) {
      throw new Error('Equipment already returned');
    }

    const updateData = {
      ActualReturnDate: new Date(),
      ReturnCondition: returnData.ReturnCondition || 'Good'
    };

    if (returnData.Notes) {
      updateData.Notes = (checkout.Notes || '') + '\nReturn: ' + returnData.Notes;
    }

    updateRowByID(SHEETS.CHECKOUTS, checkoutID, updateData, 0);

    // Update equipment status
    const newStatus = returnData.ReturnCondition === 'Damaged' ? 'Maintenance' : 'Available';
    this.updateEquipment(checkout.EquipmentID, { Status: newStatus });

    logAction(AUDIT_ACTIONS.UPDATE, 'Checkout', checkoutID, 'ActualReturnDate', '', new Date());

    return true;
  },

  /**
   * Get checkout by ID
   * @param {string} checkoutID
   * @returns {Object|null}
   */
  getCheckoutByID: function(checkoutID) {
    const data = batchGetSheetData(SHEETS.CHECKOUTS);

    for (let i = 1; i < data.length; i++) {
      const [id, equipmentID, userID, projectID, sessionID, checkoutDate,
        expectedReturnDate, actualReturnDate, checkoutCondition, returnCondition, notes] = data[i];

      if (id === checkoutID) {
        return {
          CheckoutID: id,
          EquipmentID: equipmentID,
          UserID: userID,
          ProjectID: projectID,
          SessionID: sessionID,
          CheckoutDate: checkoutDate,
          ExpectedReturnDate: expectedReturnDate,
          ActualReturnDate: actualReturnDate,
          CheckoutCondition: checkoutCondition,
          ReturnCondition: returnCondition,
          Notes: notes
        };
      }
    }

    return null;
  },

  /**
   * Get active checkouts
   * @returns {Array}
   */
  getActiveCheckouts: function() {
    const data = batchGetSheetData(SHEETS.CHECKOUTS);
    const checkouts = [];

    for (let i = 1; i < data.length; i++) {
      const [checkoutID, equipmentID, userID, projectID, sessionID, checkoutDate,
        expectedReturnDate, actualReturnDate, checkoutCondition, returnCondition, notes] = data[i];

      if (!actualReturnDate) {
        checkouts.push({
          CheckoutID: checkoutID,
          EquipmentID: equipmentID,
          UserID: userID,
          ProjectID: projectID,
          SessionID: sessionID,
          CheckoutDate: checkoutDate,
          ExpectedReturnDate: expectedReturnDate,
          CheckoutCondition: checkoutCondition,
          Notes: notes
        });
      }
    }

    return checkouts;
  },

  /**
   * Get overdue checkouts
   * @returns {Array}
   */
  getOverdueCheckouts: function() {
    const active = this.getActiveCheckouts();
    return active.filter(c => isOverdue(c.ExpectedReturnDate));
  }
};
