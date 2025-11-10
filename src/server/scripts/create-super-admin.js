const mongodb = require("mongodb");

// Constants
const DEFAULT_MONGO_HOST = "localhost";
const DEFAULT_MONGO_PORT = 27017;
const DEFAULT_MONGO_DATABASE = "tvi";
const DEFAULT_ADMIN_USERNAME = "admin";
const DEFAULT_ADMIN_PASSWORD = "admin123";
const DEFAULT_ADMIN_EMAIL = "admin@tvi.local";
const DEFAULT_CAMPAIGN_ID = "default-campaign";
const DEFAULT_CAMPAIGN_INITIAL_YEAR = 1985;
const DEFAULT_CAMPAIGN_FINAL_YEAR = 2024;
const DEFAULT_CAMPAIGN_NUM_INSPEC = 3;
const COLLECTION_USERS = "users";
const COLLECTION_CAMPAIGN = "campaign";
const ROLE_SUPER_ADMIN = "super-admin";
const MESSAGE_CONNECTED = "Conectado ao MongoDB";
const MESSAGE_ADMIN_EXISTS = "Super-admin já existe:";
const MESSAGE_ADMIN_CREATED = "Super-admin criado com sucesso!";
const MESSAGE_CAMPAIGN_EXISTS = "Campanha padrão já existe:";
const MESSAGE_CAMPAIGN_CREATED = "Campanha padrão criada com sucesso!";
const MESSAGE_CAMPAIGN_ID = "Campaign ID:";
const MESSAGE_USERNAME = "Username:";
const MESSAGE_PASSWORD = "Password:";
const MESSAGE_PASSWORD_WARNING = "IMPORTANTE: Trocar a senha em produção!";
const ERROR_CREATE_ADMIN = "Erro ao criar super-admin:";
const ERROR_CREATE_CAMPAIGN = "Erro ao criar campanha padrão:";
const MESSAGE_SCRIPT_FINISHED = "Script finalizado";
const ERROR_SCRIPT = "Erro:";
const MESSAGE_CONNECTING = "Conectando ao MongoDB:";

// Configuration from environment variables
const config = {
  mongo: {
    host: process.env.MONGO_HOST || DEFAULT_MONGO_HOST,
    port: parseInt(process.env.MONGO_PORT, 10) || DEFAULT_MONGO_PORT,
    dbname: process.env.MONGO_DATABASE || DEFAULT_MONGO_DATABASE,
  },
  admin: {
    username: process.env.ADMIN_USERNAME || DEFAULT_ADMIN_USERNAME,
    password: process.env.ADMIN_PASSWORD || DEFAULT_ADMIN_PASSWORD,
    email: process.env.ADMIN_EMAIL || DEFAULT_ADMIN_EMAIL,
  },
  campaign: {
    id: process.env.DEFAULT_CAMPAIGN_ID || DEFAULT_CAMPAIGN_ID,
    initialYear:
      parseInt(process.env.DEFAULT_CAMPAIGN_INITIAL_YEAR, 10) ||
      DEFAULT_CAMPAIGN_INITIAL_YEAR,
    finalYear:
      parseInt(process.env.DEFAULT_CAMPAIGN_FINAL_YEAR, 10) ||
      DEFAULT_CAMPAIGN_FINAL_YEAR,
    numInspec:
      parseInt(process.env.DEFAULT_CAMPAIGN_NUM_INSPEC, 10) ||
      DEFAULT_CAMPAIGN_NUM_INSPEC,
  },
};

// Debug: Log environment variables
console.log("MONGO_HOST env:", process.env.MONGO_HOST);
console.log("MONGO_PORT env:", process.env.MONGO_PORT);
console.log("MONGO_DATABASE env:", process.env.MONGO_DATABASE);
console.log("Resolved config:", JSON.stringify(config.mongo, null, 2));

const getDbConnection = async () => {
  const Db = mongodb.Db;
  const Server = mongodb.Server;

  console.log(
    MESSAGE_CONNECTING,
    `${config.mongo.host}:${config.mongo.port}/${config.mongo.dbname}`,
  );

  const db = new Db(
    config.mongo.dbname,
    new Server(config.mongo.host, config.mongo.port, { auto_reconnect: true }),
    { safe: true },
  );

  await new Promise((resolve, reject) => {
    db.open((err) => {
      if (err) reject(err);
      else resolve();
    });
  });

  console.log(MESSAGE_CONNECTED);
  return db;
};

const createSuperAdmin = async (db) => {
  try {
    const usersCollection = await new Promise((resolve, reject) => {
      db.collection(COLLECTION_USERS, (err, collection) => {
        if (err) reject(err);
        else resolve(collection);
      });
    });

    // Verificar se já existe um super-admin
    const existingAdmin = await new Promise((resolve, reject) => {
      usersCollection.findOne({ role: ROLE_SUPER_ADMIN }, (err, result) => {
        if (err) reject(err);
        else resolve(result);
      });
    });

    if (existingAdmin) {
      console.log(MESSAGE_ADMIN_EXISTS, existingAdmin.username);
      return;
    }

    // Criar super-admin
    const superAdmin = {
      username: config.admin.username,
      password: config.admin.password,
      email: config.admin.email,
      role: ROLE_SUPER_ADMIN,
      createdAt: new Date(),
    };

    // Use insert instead of insertOne for MongoDB 2.x compatibility
    await new Promise((resolve, reject) => {
      usersCollection.insert(superAdmin, { safe: true }, (err, result) => {
        if (err) reject(err);
        else resolve(result);
      });
    });
    console.log(MESSAGE_ADMIN_CREATED);
    console.log(MESSAGE_USERNAME, config.admin.username);
    console.log(MESSAGE_PASSWORD, config.admin.password);
    console.log(MESSAGE_PASSWORD_WARNING);
  } catch (error) {
    console.error(ERROR_CREATE_ADMIN, error);
    throw error;
  }
};

const createDefaultCampaign = async (db) => {
  try {
    console.log("Starting campaign creation...");
    const campaignCollection = await new Promise((resolve, reject) => {
      db.collection(COLLECTION_CAMPAIGN, (err, collection) => {
        if (err) {
          console.error("Error getting campaign collection:", err);
          reject(err);
        } else {
          console.log("Campaign collection retrieved successfully");
          resolve(collection);
        }
      });
    });

    // Verificar se já existe a campanha padrão
    console.log("Checking for existing campaign with ID:", config.campaign.id);
    const existingCampaign = await new Promise((resolve, reject) => {
      campaignCollection.findOne({ _id: config.campaign.id }, (err, result) => {
        if (err) {
          console.error("Error checking for existing campaign:", err);
          reject(err);
        } else {
          console.log("Existing campaign check result:", result);
          resolve(result);
        }
      });
    });

    if (existingCampaign) {
      console.log(MESSAGE_CAMPAIGN_EXISTS, existingCampaign._id);
      return;
    }

    console.log("No existing campaign found. Creating new campaign...");

    // Criar campanha padrão
    const defaultCampaign = {
      _id: config.campaign.id,
      initialYear: config.campaign.initialYear,
      finalYear: config.campaign.finalYear,
      password: null,
      landUse: [],
      numInspec: config.campaign.numInspec,
      showTimeseries: true,
      showPointInfo: true,
      visParam: null,
      visParams: [],
      defaultVisParam: null,
      useDynamicMaps: false,
      imageType: "landsat",
      wmsPeriod: "BOTH",
      wmsConfig: {
        enabled: false,
        baseUrl: "",
        layers: [],
      },
      geojsonFile: null,
      properties: [],
      createdAt: new Date(),
    };

    // Use insert instead of insertOne for MongoDB 2.x compatibility
    // insertOne in 2.x might not support callbacks properly
    const insertResult = await new Promise((resolve, reject) => {
      campaignCollection.insert(
        defaultCampaign,
        { safe: true },
        (err, result) => {
          if (err) {
            console.error("Insert error details:", err);
            reject(err);
          } else {
            console.log("Insert result:", result);
            resolve(result);
          }
        },
      );
    });
    console.log(MESSAGE_CAMPAIGN_CREATED);
    console.log(MESSAGE_CAMPAIGN_ID, config.campaign.id);
    console.log("Insert operation completed. Result:", insertResult);
  } catch (error) {
    console.error(ERROR_CREATE_CAMPAIGN, error);
    throw error;
  }
};

const seed = async () => {
  let db;
  try {
    db = await getDbConnection();
    console.log("Creating super admin...");
    await createSuperAdmin(db);
    console.log(
      "Super admin creation completed. Starting campaign creation...",
    );
    await createDefaultCampaign(db);
    console.log("Campaign creation completed.");
  } catch (error) {
    console.error(ERROR_SCRIPT, error);
    console.error("Error stack:", error.stack);
    throw error;
  } finally {
    if (db) {
      console.log("Closing database connection...");
      db.close();
    }
  }
};

// Executar se chamado diretamente
if (require.main === module) {
  seed()
    .then(() => {
      console.log(MESSAGE_SCRIPT_FINISHED);
      process.exit(0);
    })
    .catch((error) => {
      console.error(ERROR_SCRIPT, error);
      process.exit(1);
    });
}

module.exports = { createSuperAdmin, createDefaultCampaign, seed };
