-- CreateTable
CREATE TABLE "ProjectSalesPeriod" (
    "id" TEXT NOT NULL,
    "projectId" TEXT NOT NULL,
    "source" TEXT NOT NULL DEFAULT 'ozon',
    "period" TEXT NOT NULL,
    "qty" INTEGER NOT NULL,
    "sumRub" DECIMAL(65,30) NOT NULL,
    "avgPriceRub" DECIMAL(65,30),
    "ownQty" INTEGER,
    "ownSumRub" DECIMAL(65,30),
    "cards" INTEGER NOT NULL,
    "cardsTotal" INTEGER NOT NULL,
    "prevSameQty" INTEGER,
    "prevSameSum" DECIMAL(65,30),
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ProjectSalesPeriod_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "ProjectSalesPeriod_projectId_idx" ON "ProjectSalesPeriod"("projectId");

-- CreateIndex
CREATE UNIQUE INDEX "ProjectSalesPeriod_projectId_source_period_key" ON "ProjectSalesPeriod"("projectId", "source", "period");

-- AddForeignKey
ALTER TABLE "ProjectSalesPeriod" ADD CONSTRAINT "ProjectSalesPeriod_projectId_fkey" FOREIGN KEY ("projectId") REFERENCES "Project"("id") ON DELETE CASCADE ON UPDATE CASCADE;

