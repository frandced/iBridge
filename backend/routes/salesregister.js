
const express = require("express");
const multer = require("multer");
const csv = require("csv-parser");
const path = require("path");
const { Readable } = require("stream");
const { getPool } = require("../db");
const sql = require("mssql");

const router = express.Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 25 * 1024 * 1024 },
  fileFilter: (req, file, cb) => {
    if (path.extname(file.originalname).toLowerCase() !== ".csv") {
      return cb(new Error("Only CSV files are allowed."));
    }
    cb(null, true);
  },
});

const expectedHeaders = [
  "DSR Route Name",
  "DSR Salesman Code",
  "DSR Salesman Name",
  "Order No",
  "Order Date",
  "Settlement Date And Time",
  "Document Number",
  "Document Date",
  "LoadOut No",
  "LoadOut Status",
  "Outlet Code",
  "Outlet Name",
  "Outlet Class",
  "Item Code",
  "Item Name",
  "Brand",
  "Parent SKU",
  "Pack Size",
  "Pack Type",
  "BPC",
  "Is FreeGood",
  "Qty (EA)",
  "Qty (CS)",
  "Qty (EC)",
  "Basic_Price",
  "Promotion Total",
  "Net Amt",
  "Wallet Total",
  "Order Type",
  "Item Type",
  "SalesmanCategory1",
  "SalesmanCategory2",
  "SalesmanCategory3",
];

const documentLevelFields = [
  "Order No",
  "Order Date",
  "Settlement Date And Time",
  "Document Number",
  "Document Date",
  "LoadOut No",
  "LoadOut Status",
];

// All these fields must be blank before a row is excluded.
const emptyDetailFields = [
  "Item Code",
  "Item Name",
  "Qty (EA)",
  "Qty (CS)",
  "Qty (EC)",
  "Net Amt",
];

const headerAliases = {
  "Settlement Date": "Settlement Date And Time",
};

const normalizeHeader = (header) =>
  headerAliases[header.trim()] || header.trim();

const isBlank = (value) =>
  value === undefined ||
  value === null ||
  String(value).trim() === "";

/*
==========================================================
DOCUMENT INFORMATION FILL-DOWN
==========================================================
*/

function applyDocumentFillDown(rows) {
  let currentDocument = null;

  const filledCounts = Object.fromEntries(
    documentLevelFields.map((field) => [field, 0])
  );

  let rowsWithDocumentContext = 0;
  let rowsWithoutDocumentContext = 0;
  let documentHeadersFound = 0;

  for (const row of rows) {
    const documentNumber = row["Document Number"];

    // A populated document number starts a new context.
    if (!isBlank(documentNumber)) {
      currentDocument = {};

      documentLevelFields.forEach((field) => {
        currentDocument[field] = isBlank(row[field])
          ? ""
          : String(row[field]).trim();
      });

      documentHeadersFound++;
    }

    if (!currentDocument) {
      rowsWithoutDocumentContext++;
      continue;
    }

    rowsWithDocumentContext++;

    // Fill blanks only. Never overwrite populated values.
    documentLevelFields.forEach((field) => {
      if (
        isBlank(row[field]) &&
        !isBlank(currentDocument[field])
      ) {
        row[field] = currentDocument[field];
        filledCounts[field]++;
      }
    });
  }

  return {
    documentHeadersFound,
    rowsWithDocumentContext,
    rowsWithoutDocumentContext,
    filledCounts,
    totalValuesFilled: Object.values(filledCounts).reduce(
      (total, count) => total + count,
      0
    ),
  };
}

/*
==========================================================
EMPTY DETAIL ROW DETECTION
==========================================================
*/

function isEmptyDetailRow(row) {
  return emptyDetailFields.every((field) =>
    isBlank(row[field])
  );
}

function filterEmptyDetailRows(rows) {
  const validRows = [];
  const excludedRows = [];

  rows.forEach((row, index) => {
    if (isEmptyDetailRow(row)) {
      excludedRows.push({
        sourceRowNumber: index + 2,
        documentNumber: row["Document Number"] || "",
        reason: "All six sales-detail fields are blank.",
      });
    } else {
      validRows.push(row);
    }
  });

  return {
    validRows,
    excludedRows,
  };
}

/*
==========================================================
CSV PARSER
==========================================================
*/

function parseCSV(buffer) {
  return new Promise((resolve, reject) => {
    const sourceRows = [];
    let headers = [];
    let headerError = null;

    const parser = csv({
      strict: true,

      mapHeaders: ({ header, index }) => {
        const cleanHeader =
          index === 0
            ? header.replace(/^\uFEFF/, "").trim()
            : header.trim();

        return normalizeHeader(cleanHeader);
      },
    });

    parser.on("headers", (receivedHeaders) => {
      headers = receivedHeaders.map(normalizeHeader);

      const missing = expectedHeaders.filter(
        (header) => !headers.includes(header)
      );

      const unexpected = headers.filter(
        (header) => !expectedHeaders.includes(header)
      );

      const duplicateHeaders = headers.filter(
        (header, index) => headers.indexOf(header) !== index
      );

      if (
        missing.length ||
        unexpected.length ||
        headers.length !== expectedHeaders.length ||
        duplicateHeaders.length
      ) {
        headerError = {
          missing,
          unexpected,
          duplicateHeaders,
        };

        parser.destroy(
          new Error("CSV headers do not match the staging table.")
        );
      }
    });

    parser.on("data", (row) => sourceRows.push(row));

    parser.on("error", (error) => {
      if (headerError) {
        reject(Object.assign(error, { headerError }));
      } else {
        reject(error);
      }
    });

    parser.on("end", () => {
      // First fill document information across continuation rows.
      const fillDownSummary = applyDocumentFillDown(sourceRows);

      // Then remove only completely empty detail rows.
      const {
        validRows,
        excludedRows,
      } = filterEmptyDetailRows(sourceRows);

      resolve({
        headers,
        sourceRows,
        rows: validRows,
        excludedRows,
        fillDownSummary,
      });
    });

    Readable.from([buffer]).pipe(parser);
  });
}

/*
==========================================================
PREVIEW CSV
POST /api/sales-register/preview
==========================================================
*/

router.post("/preview", upload.single("file"), async (req, res) => {
  if (!req.file) {
    return res.status(400).json({
      success: false,
      message: "Please select a CSV file.",
    });
  }

  try {
    const {
      headers,
      sourceRows,
      rows,
      excludedRows,
      fillDownSummary,
    } = await parseCSV(req.file.buffer);

    if (!sourceRows.length) {
      return res.status(400).json({
        success: false,
        message: "The CSV file contains no data rows.",
      });
    }

    if (!rows.length) {
      return res.status(400).json({
        success: false,
        message:
          "No valid sales-detail rows were found. All rows are empty.",
        sourceRows: sourceRows.length,
        excludedEmptyRows: excludedRows.length,
      });
    }

    const sampleRows = rows.slice(0, 5).map((row) =>
      Object.fromEntries(
        expectedHeaders.map((header) => [
          header,
          row[header] ?? "",
        ])
      )
    );

    return res.json({
      success: true,
      message: "CSV validation successful.",
      filename: req.file.originalname,
      totalRows: sourceRows.length,
      totalColumns: headers.length,
      sourceRows: sourceRows.length,
      validRows: rows.length,
      excludedEmptyRows: excludedRows.length,
      excludedRows,
      sampleRows,
      fillDownSummary,
    });
  } catch (error) {
    return res.status(400).json({
      success: false,
      message: error.headerError
        ? "CSV headers do not match the staging table."
        : error.message,
      details: error.headerError || null,
    });
  }
});

/*
==========================================================
UPLOAD CSV TO SQL STAGING
POST /api/sales-register/upload
==========================================================
*/

router.post("/upload", upload.single("file"), async (req, res) => {
  if (!req.file) {
    return res.status(400).json({
      success: false,
      message: "Please select a CSV file.",
    });
  }

  if (req.body.confirmReset !== "true") {
    return res.status(400).json({
      success: false,
      message:
        "Confirmation is required before starting a new run.",
    });
  }

  let transaction;
  let transactionStarted = false;

  try {
    const {
      sourceRows,
      rows,
      excludedRows,
      fillDownSummary,
    } = await parseCSV(req.file.buffer);

    if (!sourceRows.length || !rows.length) {
      return res.status(400).json({
        success: false,
        message: "No valid sales-detail rows are available.",
      });
    }

    const pool = await getPool();

    transaction = new sql.Transaction(pool);

    await transaction.begin();
    transactionStarted = true;

    // Acquire exclusive processing lock.
    const lockResult = await new sql.Request(transaction).query(`
      DECLARE @LockResult int;

      EXEC @LockResult = sys.sp_getapplock
        @Resource = 'STRIDE_LHSALESREGISTER_PROCESSING',
        @LockMode = 'Exclusive',
        @LockOwner = 'Transaction',
        @LockTimeout = 0;

      SELECT @LockResult AS LockResult;
    `);

    const lockStatus = lockResult.recordset[0].LockResult;

    if (lockStatus < 0) {
      throw new Error(
        "Another Sales Register processing run is already active."
      );
    }

    // Clear previous staging and working data.
    await new sql.Request(transaction).query(`
      TRUNCATE TABLE dbo.stg_LHSalesRegister;
      TRUNCATE TABLE dbo.wrk_LHSalesRegister;
    `);

    // Prepare SQL bulk insert.
    const table = new sql.Table("dbo.stg_LHSalesRegister");
    table.create = false;

    expectedHeaders.forEach((column) => {
      table.columns.add(column, sql.NVarChar(255), {
        nullable: true,
      });
    });

    // Insert only valid detail rows.
    rows.forEach((row) => {
      table.rows.add(
        ...expectedHeaders.map((column) => {
          const value = row[column];

          return isBlank(value) ? null : String(value);
        })
      );
    });

    await new sql.Request(transaction).bulk(table);

    // Verify the imported rows.
    const verification = await new sql.Request(transaction).query(`
      SELECT
        COUNT_BIG(*) AS ImportedRows,

        COUNT_BIG(
          CASE
            WHEN [Settlement Date And Time] IS NULL
              OR LTRIM(RTRIM([Settlement Date And Time])) = ''
            THEN 1
          END
        ) AS MissingSettlementDates,

        COUNT_BIG(
          CASE
            WHEN [Document Number] IS NULL
              OR LTRIM(RTRIM([Document Number])) = ''
            THEN 1
          END
        ) AS MissingDocumentNumbers

      FROM dbo.stg_LHSalesRegister;
    `);

    const importedRows = Number(
      verification.recordset[0].ImportedRows
    );

    const missingSettlementDates = Number(
      verification.recordset[0].MissingSettlementDates
    );

    const missingDocumentNumbers = Number(
      verification.recordset[0].MissingDocumentNumbers
    );

    if (importedRows !== rows.length) {
      throw new Error(
        `Import count mismatch. Expected ${rows.length}, received ${importedRows}.`
      );
    }

    // Commit only after successful verification.
    await transaction.commit();
    transactionStarted = false;
    
    // Run the existing SQL processing pipeline.
const processingSteps = [
  "dbo.sp_Repair_LHSalesRegisterItemCodes",
  "dbo.sp_Load_CleansedLHSalesRegister",
  "dbo.sp_Load_wrk_LHSalesRegister",
  "dbo.sp_Match_LHSalesRegisterSRV",
];

const processingLog = [];

for (const procedure of processingSteps) {
  await pool.request().execute(procedure);

  processingLog.push({
    procedure,
    status: "COMPLETED",
  });
}

// Generate the five final Odoo result sets.
const finalResult = await pool
  .request()
  .execute("dbo.sp_GenerateLHSalesRegisterOdooLoad");

const resultSets = finalResult.recordsets || [];

// Return every processed working-table row for review in STRIDE.
// This includes rows that are not eligible for the final Odoo export.
const workingSalesRegisterResult = await pool
  .request()
  .query("SELECT * FROM dbo.wrk_LHSalesRegister;");

return res.json({
  success: true,
  message: "Sales Register processed successfully.",
  filename: req.file.originalname,

  sourceRows: sourceRows.length,
  importedRows,
  excludedEmptyRows: excludedRows.length,

  missingSettlementDates,
  missingDocumentNumbers,

  fillDownSummary,

  destination: "dbo.stg_LHSalesRegister",
  workingTableCleared: true,

  processingLog,

  processingResults: {
    documentValidation: resultSets[0] || [],
    lineValidation: resultSets[1] || [],
    excludedItems: resultSets[2] || [],
    blockingLines: resultSets[3] || [],
    odooFile: resultSets[4] || [],
    workingSalesRegister: workingSalesRegisterResult.recordset || [],
  },

  status: "PROCESSING_COMPLETED",
});;

  } catch (error) {
    if (transactionStarted && transaction) {
      try {
        await transaction.rollback();
      } catch (rollbackError) {
        console.error(
          "Rollback failed:",
          rollbackError.message
        );
      }
    }

    console.error("Sales Register upload failed:", error);

    return res.status(500).json({
      success: false,
      message:
        error.message || "Sales Register upload failed.",
      status: "UPLOAD_FAILED",
    });
  }
});

module.exports = router;
