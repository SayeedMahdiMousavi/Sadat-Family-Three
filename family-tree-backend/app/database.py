from prisma import Prisma
from contextlib import asynccontextmanager

prisma = Prisma()

@asynccontextmanager
async def get_db():
    if not prisma.is_connected():
        await prisma.connect()
    try:
        yield prisma
    finally:
        pass

async def connect_db():
    await prisma.connect()

async def disconnect_db():
    await prisma.disconnect()
