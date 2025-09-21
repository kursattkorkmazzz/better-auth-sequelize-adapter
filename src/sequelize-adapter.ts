import { BetterAuthError } from "better-auth";
import {
  type AdapterDebugLogs,
  CleanedWhere,
  createAdapterFactory,
  CustomAdapter,
} from "better-auth/adapters";
import { FindOptions, Op, Order, Sequelize, WhereOptions } from "sequelize";

interface SequelizeAdapterOptions {
  sequelizeInstance: Sequelize; // An instance of Sequelize connected to your database.
  usePlural?: boolean; // Whether the table names in the schema are plural.
  debugLogs?: AdapterDebugLogs; // Whether to enable debug logs.
  supportsJSON?: boolean; // Whether the database supports JSON. (Default: false)
  supportsDates?: boolean; // Whether the database supports dates. (Default: true)
  supportsBooleans?: boolean; // Whether the database supports booleans. (Default: true)
  supportsNumericIds?: boolean; // Whether the database supports auto-incrementing numeric IDs. (Default: true)
}

export const SequelizeAdapter = (config: SequelizeAdapterOptions) => {
  return createAdapterFactory({
    config: {
      adapterId: "sequelize-orm-adapter", // A unique identifier for the adapter.
      adapterName: "Sequelize ORM Adapter", // The name of the adapter.
      usePlural: config.usePlural ?? false,
      debugLogs: config.debugLogs ?? false,
      supportsJSON: config.supportsJSON ?? false,
      supportsDates: config.supportsDates ?? true,
      supportsBooleans: config.supportsBooleans ?? true,
      supportsNumericIds: config.supportsNumericIds ?? true,
      transaction: false, // TODO: Implement transactions when needed.
    },
    adapter: ({ options, getFieldName }): CustomAdapter => {
      const convertSelect = (model: string, select?: string[]) => {
        if (!select || select.length === 0) return undefined;
        // Field name'leri database field name'lerine çevir
        return select.map((field) => getFieldName({ field, model }));
      };
      const convertOperator = (op: string): symbol => {
        switch (op) {
          case "eq":
            return Op.eq;
          case "ne":
            return Op.ne;
          case "lt":
            return Op.lt;
          case "lte":
            return Op.lte;
          case "gt":
            return Op.gt;
          case "gte":
            return Op.gte;
          case "in":
            return Op.in;
          case "not_in":
            return Op.notIn;
          case "starts_with":
            return Op.startsWith;
          case "ends_with":
            return Op.endsWith;
          case "contains":
            return Op.substring;
          default:
            throw new BetterAuthError(`Operator ${op} is not supported.`);
        }
      };
      const convertWhereClause = (
        model: string,
        where: CleanedWhere[] | undefined
      ) => {
        if (!where || where.length === 0) return {};
        if (where.length === 1) {
          const w = where[0];
          if (!w) return {};
          return {
            [getFieldName({ field: w.field, model: model })]: {
              [convertOperator(w.operator)]: w.value,
            },
          };
        }

        const and = where.filter((w) => w.connector === "AND" || !w.connector);
        const or = where.filter((w) => w.connector === "OR");

        const andClauses = and.map((w) => {
          return {
            [getFieldName({ field: w.field, model: model })]: {
              [convertOperator(w.operator)]: w.value,
            },
          };
        });

        const orClauses = or.map((w) => {
          return {
            [getFieldName({ field: w.field, model: model })]: {
              [convertOperator(w.operator)]: w.value,
            },
          };
        });

        return {
          ...(andClauses.length ? { [Op.and]: andClauses } : {}),
          ...(orClauses.length ? { [Op.or]: orClauses } : {}),
        };
      };
      const retrieveModel = (
        sequelizeInstance: Sequelize,
        modelName: string
      ) => {
        const model = sequelizeInstance.models[modelName];
        if (!model) {
          throw new BetterAuthError(
            `Model ${modelName} not found in Sequelize instance.`
          );
        }
        return model;
      };
      const sortByToSequelizeOrder = (
        sortBy:
          | {
              field: string;
              direction: "asc" | "desc";
            }
          | undefined
      ): Order => {
        if (!sortBy) {
          return [];
        }
        const order: Order = [
          [sortBy.field, sortBy.direction.toUpperCase() as "ASC" | "DESC"],
        ];
        return order;
      };

      return {
        create: async ({ model, data, select }) => {
          const modelInstance = retrieveModel(config.sequelizeInstance, model);

          // Data'yı field mapping ile çevir
          const mappedData = Object.keys(data).reduce((acc, key) => {
            const dbFieldName = getFieldName({ field: key, model });
            acc[dbFieldName] = data[key];
            return acc;
          }, {} as any);

          const createdRecord = await modelInstance.create(mappedData);
          const result = createdRecord.toJSON();

          // Eğer select belirtilmişse sadece o alanları döndür
          if (select && select.length > 0) {
            const selectedData: any = {};
            select.forEach((field) => {
              const dbFieldName = getFieldName({ field, model });
              if (result[dbFieldName] !== undefined) {
                selectedData[field] = result[dbFieldName];
              }
            });
            return selectedData;
          }
          return result;
        },
        update: async ({ model, update, where }) => {
          const modelInstance = retrieveModel(config.sequelizeInstance, model);
          const whereClaues: WhereOptions = convertWhereClause(model, where);

          const foundRecord = await modelInstance.findOne({
            where: whereClaues,
          });

          if (!foundRecord) {
            throw new BetterAuthError(
              `Model ${model} does not exist in the database.`
            );
          }
          foundRecord.set(update as Partial<any>);
          return (await foundRecord.save()).toJSON();
        },
        count: async ({ model, where }): Promise<number> => {
          const modelInstance = retrieveModel(config.sequelizeInstance, model);
          const whereClaues: WhereOptions = convertWhereClause(model, where);
          const count = await modelInstance.count({ where: whereClaues });
          return count;
        },
        delete: async ({ model, where }): Promise<void> => {
          const modelInstance = retrieveModel(config.sequelizeInstance, model);
          const whereClaues: WhereOptions = convertWhereClause(model, where);
          await modelInstance.destroy({ where: whereClaues });
          return;
        },
        deleteMany: async ({ model, where }): Promise<number> => {
          const modelInstance = retrieveModel(config.sequelizeInstance, model);
          const whereClaues: WhereOptions = convertWhereClause(model, where);

          const deletedCount = await modelInstance.destroy({
            where: whereClaues,
          });
          return deletedCount;
        },
        findMany: async ({ model, limit, offset, where, sortBy }) => {
          const modelInstance = retrieveModel(config.sequelizeInstance, model);
          const whereClaues: WhereOptions = convertWhereClause(model, where);

          const sortByClause = sortByToSequelizeOrder(sortBy);
          const findOptions: FindOptions = {
            where: whereClaues,
            limit: limit,
            order: sortByClause,
          };
          if (offset) findOptions.offset = offset;
          const foundRecords = await modelInstance.findAll(findOptions);
          return foundRecords.map((record) => record.toJSON());
        },
        findOne: async ({ model, where, select }) => {
          const modelInstance = retrieveModel(config.sequelizeInstance, model);
          const whereClaues: WhereOptions = convertWhereClause(model, where);

          // Select parametresini Sequelize attributes'e çevir
          const findOptions: FindOptions = {
            where: whereClaues,
          };

          const attributes = convertSelect(model, select);

          if (attributes) {
            findOptions.attributes = attributes;
          }

          const foundRecord = await modelInstance.findOne(findOptions);
          return foundRecord?.toJSON() || null;
        },
        updateMany: async ({ model, update, where }): Promise<number> => {
          const modelInstance = retrieveModel(config.sequelizeInstance, model);
          const whereClaues: WhereOptions = convertWhereClause(model, where);
          const [affectedCound] = await modelInstance.update(
            {
              ...(update as Partial<any>),
            },
            {
              where: whereClaues,
            }
          );
          return affectedCound;
        },
      };
    },
  });
};
